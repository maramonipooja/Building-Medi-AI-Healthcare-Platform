import os
import re
import numpy as np
from app.core.config import settings

# Attempt LangChain/FAISS imports with graceful fallback
try:
    import faiss
    from langchain_community.vectorstores import FAISS
    from langchain_core.documents import Document
    # Use a lightweight sentence-transformer embedding model if possible
    # We will load it lazily
    FAISS_AVAILABLE = True
except ImportError:
    FAISS_AVAILABLE = False

# Setup a local rich QA knowledge base for fallback semantic mapping
KNOWLEDGE_BASE = [
    {
        "keywords": ["fever", "cough", "cold", "chills", "flu", "influenza", "sore throat"],
        "category": "Symptoms & Illness",
        "title": "Colds, Flu, and Viral Infections",
        "content": "Viral upper respiratory infections typically present with fever, cough, runny nose, and fatigue. Home care includes plenty of bed rest, staying hydrated with water or warm broths, and using saline drops for congestion. Over-the-counter antipyretics like paracetamol can alleviate fever. If you experience shortness of breath, chest pain, or a fever exceeding 103°F (39.4°C), seek immediate medical evaluation."
    },
    {
        "keywords": ["diabetes", "sugar", "insulin", "glucose", "hba1c"],
        "category": "Diet & Chronic Illness",
        "title": "Managing Diabetes and Blood Sugar",
        "content": "For blood sugar management, prioritize complex carbohydrates (oats, brown rice, quinoa), lean proteins (fish, chicken, tofu), and healthy fats (avocados, olive oil). Limit processed foods, carbonated sodas, and white flour. Standard diagnostic screens include fasting blood glucose and HbA1c (which checks 3-month average blood glucose levels). Engage in 30 minutes of moderate exercise daily to improve insulin sensitivity."
    },
    {
        "keywords": ["hypertension", "blood pressure", "bp", "cardio", "sodium", "salt"],
        "category": "Diet & Heart Health",
        "title": "Hypertension and Cardiac Wellness",
        "content": "Hypertension is managed effectively using the DASH (Dietary Approaches to Stop Hypertension) diet, which features low-sodium meals (< 1,500 mg per day), rich potassium (bananas, sweet potatoes, spinach), and calcium. Regular aerobic exercises (walking, jogging, swimming) strengthen the heart muscle. Avoid tobacco products and limit caffeine intake."
    },
    {
        "keywords": ["paracetamol", "ibuprofen", "metformin", "aspirin", "antibiotics", "dosage"],
        "category": "Medication Information",
        "title": "Common Medications and Safety Guidelines",
        "content": "Paracetamol (Acetaminophen) is a primary painkiller/fever reducer; ensure not to exceed 4,000 mg in 24 hours to prevent liver toxicity. Ibuprofen is an anti-inflammatory (NSAID) and should be taken with food to protect the stomach lining. Metformin is used for type 2 diabetes management. Remember: Antibiotics only cure bacterial infections, not viral ones, and must always be finished as prescribed."
    },
    {
        "keywords": ["exercise", "workout", "cardio", "strength", "fitness", "weight loss"],
        "category": "Fitness & Physical Activity",
        "title": "Healthy Exercise Prescriptions",
        "content": "For general health, the WHO recommends at least 150 minutes of moderate-intensity cardiorespiratory activity (e.g., brisk walking, cycling) per week, paired with strength training twice a week. Ensure to warm up for 5 minutes beforehand, monitor heart rate, and hydrate before, during, and after physical exertion."
    },
    {
        "keywords": ["appointment", "book", "schedule", "doctor", "specialist", "visit"],
        "category": "Platform Assistance",
        "title": "Booking Doctor Appointments",
        "content": "You can easily schedule a consultation with our qualified medical team via the Appointments tab. Filter by specialty (Cardiology, Pediatrics, Pulmonology, Endocrinology, etc.), choose an available time slot, and book your visit. Doctors can accept or modify slots directly within their dashboard."
    }
]

class MedicalRAGEngine:
    def __init__(self):
        self.kb = KNOWLEDGE_BASE
        self.vector_db = None
        self.gemini_client = None
        
        # Initialize Gemini API if configured
        if settings.GEMINI_API_KEY:
            try:
                import google.generativeai as genai
                genai.configure(api_key=settings.GEMINI_API_KEY)
                self.gemini_client = genai.GenerativeModel('gemini-1.5-flash')
                print("Gemini API Client configured successfully for RAG.")
            except Exception as e:
                print(f"Failed to initialize Gemini API Client: {e}")

    def query(self, user_query: str) -> dict:
        # 1. Retrieve matching documents from local knowledge base using keyword score matching
        matched_docs = self._retrieve_documents(user_query)
        context_str = "\n\n".join([f"Category: {doc['category']}\nTitle: {doc['title']}\nInformation: {doc['content']}" for doc in matched_docs])

        # 2. Generate response using Gemini (if available) or Fallback heuristic generator
        if self.gemini_client:
            try:
                prompt = (
                    f"You are MediAI's expert medical chatbot. Answer the patient's query using the provided medical context. "
                    f"If the context doesn't contain the answer, use your medical knowledge to answer accurately but always highlight health guidelines. "
                    f"Keep the language reassuring, precise, and professional.\n\n"
                    f"Context:\n{context_str}\n\n"
                    f"User Query: {user_query}\n\n"
                    f"Response (remember to end with a medical disclaimer):"
                )
                response = self.gemini_client.generate_content(prompt)
                ai_text = response.text
                return {
                    "answer": ai_text,
                    "sources": matched_docs,
                    "model_used": "Gemini-1.5-Flash"
                }
            except Exception as e:
                print(f"Gemini generation failed: {e}. Falling back to heuristic responder.")

        # Fallback Heuristic Generator
        ai_text = self._generate_heuristic_answer(user_query, matched_docs)
        return {
            "answer": ai_text,
            "sources": matched_docs,
            "model_used": "MediAI Native RAG Engine"
        }

    def _retrieve_documents(self, query: str):
        query_words = set(re.findall(r'\w+', query.lower()))
        scored_docs = []
        
        for doc in self.kb:
            score = 0
            for kw in doc["keywords"]:
                if kw in query.lower():
                    score += 3
            # Intersect words for partial credit
            doc_words = set([w.lower() for w in doc["keywords"]])
            intersection = query_words.intersection(doc_words)
            score += len(intersection)
            
            if score > 0:
                scored_docs.append((score, doc))
                
        # Sort documents by match score descending
        scored_docs = sorted(scored_docs, key=lambda x: x[0], reverse=True)
        
        # Return top 2 matching documents
        if scored_docs:
            return [item[1] for item in scored_docs[:2]]
        else:
            # Fallback to general info if no match
            return [self.kb[0]]

    def _generate_heuristic_answer(self, query: str, matched_docs: list) -> str:
        # Construct a beautiful response incorporating the retrieved knowledge
        doc = matched_docs[0]
        answer = f"Thank you for reaching out. Based on your query regarding '{query}', I found some relevant information under our **{doc['category']}** resources:\n\n"
        answer += f"### {doc['title']}\n{doc['content']}\n\n"
        
        # Add interactive recommendation
        if doc["title"] == "Colds, Flu, and Viral Infections":
            answer += "🧑‍⚕️ **Next Steps:** If your fever is high or you have breathing concerns, please schedule a consultation with our *Pulmonologist* or *General Physician* using the Appointments tab.\n"
        elif doc["title"] == "Managing Diabetes and Blood Sugar":
            answer += "🍎 **Diet Advice:** Focus on eating fresh greens, healthy proteins, and check your fasting blood sugar values regularly.\n"
        elif doc["title"] == "Hypertension and Cardiac Wellness":
            answer += "❤️ **Cardiac Advice:** Monitor your blood pressure twice daily, limit salt intake, and avoid strenuous physical tasks without medical clearance.\n"
        elif doc["title"] == "Booking Doctor Appointments":
            answer += "📅 **Action Required:** Navigating to the Appointments page allows you to book consultations directly in under a minute.\n"
            
        answer += "\n*Disclaimer: This response is generated by an AI assistant for informational purposes only. It is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a healthcare professional for clinical decisions.*"
        return answer
