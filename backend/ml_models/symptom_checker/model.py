import os
import pickle
import numpy as np

# Metadata maps for diseases
DISEASE_METADATA = {
    "Influenza (Flu)": {
        "risk_level": "Medium",
        "specialist": "General Physician",
        "home_care": "Rest, stay hydrated, take over-the-counter pain/fever reducers. Monitor body temperature."
    },
    "COVID-19": {
        "risk_level": "Medium-High",
        "specialist": "Infectious Disease Specialist / Pulmonologist",
        "home_care": "Self-isolate immediately, monitor blood oxygen saturation (SpO2), rest, keep hydrated, seek emergency care if breathing is difficult."
    },
    "Diabetes Mellitus": {
        "risk_level": "Medium",
        "specialist": "Endocrinologist",
        "home_care": "Monitor blood glucose levels, maintain a low-glycemic balanced diet, perform regular light physical activity, and follow medication routines."
    },
    "Hypertension (High Blood Pressure)": {
        "risk_level": "Medium-High",
        "specialist": "Cardiologist",
        "home_care": "Regularly monitor blood pressure, reduce sodium (salt) intake, engage in stress-reduction techniques, and limit caffeine and alcohol."
    },
    "Pneumonia": {
        "risk_level": "High",
        "specialist": "Pulmonologist / General Physician",
        "home_care": "Seek medical evaluation immediately. Rest, consume warm fluids, use a humidifier, and take prescribed antibiotics/antivirals."
    },
    "Migraine": {
        "risk_level": "Low",
        "specialist": "Neurologist",
        "home_care": "Rest in a quiet, dark room. Apply a cool compress to your forehead, stay hydrated, and note potential trigger foods/stressors."
    },
    "Gastroesophageal Reflux Disease (GERD)": {
        "risk_level": "Low",
        "specialist": "Gastroenterologist",
        "home_care": "Eat smaller, more frequent meals. Avoid lying down for 3 hours after eating. Elevate the head of your bed and avoid trigger foods (spicy, acidic)."
    },
    "Allergic Rhinitis": {
        "risk_level": "Low",
        "specialist": "Allergist / ENT Specialist",
        "home_care": "Minimize exposure to known allergens (pollen, dust mites, pet dander). Use saline nasal rinses or antihistamines as recommended."
    },
    "Asthma": {
        "risk_level": "Medium-High",
        "specialist": "Pulmonologist / Allergist",
        "home_care": "Keep your rescue inhaler accessible at all times. Identify and avoid triggers like smoke, dust, cold air, and physical overexertion."
    },
    "Urinary Tract Infection (UTI)": {
        "risk_level": "Medium",
        "specialist": "Urologist / General Physician",
        "home_care": "Drink abundant water to flush out bacteria. Avoid carbonated/caffeinated drinks. Consult a doctor for diagnostic test and antibiotic prescription."
    }
}

class SymptomPredictor:
    def __init__(self):
        self.model_dir = os.path.dirname(os.path.abspath(__file__))
        self.model_path = os.path.join(self.model_dir, "symptom_model.pkl")
        self.model = None
        self.features = []
        self.classes = []
        self._load_or_train()

    def _load_or_train(self):
        if not os.path.exists(self.model_path):
            print("Symptom model pickle not found. Running training script...")
            from ml_models.symptom_checker.train import train_model
            train_model()
            
        with open(self.model_path, "rb") as f:
            data = pickle.load(f)
            self.model = data["model"]
            self.features = data["features"]
            self.classes = data["classes"]

    def predict(self, age: int, gender: str, weight: float, height: float, active_symptoms: list[str]):
        # Encode symptoms vector
        x_vec = np.zeros(len(self.features))
        for sym in active_symptoms:
            sym_clean = sym.strip().lower().replace(" ", "_")
            if sym_clean in self.features:
                idx = self.features.index(sym_clean)
                x_vec[idx] = 1.0

        # Predict probabilities
        x_reshaped = x_vec.reshape(1, -1)
        probs = self.model.predict_proba(x_reshaped)[0]
        
        # Sort predictions by probability descending
        results = []
        for i, prob in enumerate(probs):
            disease = self.classes[i]
            meta = DISEASE_METADATA.get(disease, {
                "risk_level": "Low",
                "specialist": "General Physician",
                "home_care": "Consult a physician."
            })
            results.append({
                "disease": disease,
                "confidence": float(prob),
                "risk_level": meta["risk_level"],
                "specialist": meta["specialist"],
                "home_care": meta["home_care"]
            })
            
        results = sorted(results, key=lambda x: x["confidence"], reverse=True)
        top_prediction = results[0]

        # Generate Explainable AI (SHAP replacement/fallback)
        explanations = self._generate_explanations(x_vec, top_prediction["disease"])

        return {
            "prediction": top_prediction,
            "all_predictions": results[:3], # return top 3 possible diseases
            "explanations": explanations
        }

    def _generate_explanations(self, x_vec, target_disease):
        # We want to show which symptoms contributed to the top prediction
        # Let's try SHAP first. If SHAP is not installed or fails, we implement a math-based fallback
        target_idx = self.classes.index(target_disease)
        
        shap_importances = {}
        try:
            import shap
            # Create a TreeExplainer
            explainer = shap.TreeExplainer(self.model)
            shap_values = explainer.shap_values(x_vec.reshape(1, -1))
            
            # shap_values shape: [classes][samples, features] or [samples, features, classes] depending on version
            # Let's check format safely
            if isinstance(shap_values, list):
                # multi-class list of arrays
                class_shap = shap_values[target_idx][0]
            else:
                if len(shap_values.shape) == 3:
                    class_shap = shap_values[0, :, target_idx]
                else:
                    class_shap = shap_values[0, :]
                    
            for i, feat in enumerate(self.features):
                shap_importances[feat] = float(class_shap[i])
        except Exception as e:
            print(f"SHAP explainer failed or not installed: {str(e)}. Using feature importance fallback.")
            # Fallback: combine the patient's active symptoms with model feature importances
            # Active symptoms that align with the target disease get positive contribution
            feature_importances = self.model.feature_importances_
            
            # Create a synthetic contribution score
            # We look at the correlation: if symptom is present, score is proportional to importance
            for i, feat in enumerate(self.features):
                is_active = x_vec[i] > 0
                # Give higher positive scores to symptoms that are typical for the disease
                typical_symptoms = {
                    "Influenza (Flu)": ["fever", "cough", "body_aches", "headache", "runny_nose"],
                    "COVID-19": ["fever", "cough", "loss_of_taste_or_smell", "fatigue", "shortness_of_breath"],
                    "Diabetes Mellitus": ["increased_thirst", "frequent_urination", "increased_hunger", "fatigue", "blurred_vision"],
                    "Hypertension (High Blood Pressure)": ["headache", "dizziness", "chest_pain"],
                    "Pneumonia": ["fever", "cough", "shortness_of_breath", "chest_pain", "fatigue"],
                    "Migraine": ["headache", "dizziness", "blurred_vision"],
                    "GERD": ["acid_reflux", "heartburn", "chest_pain"],
                    "Allergic Rhinitis": ["sneezing", "runny_nose", "sore_throat", "fatigue"],
                    "Asthma": ["shortness_of_breath", "wheezing", "cough", "chest_pain"],
                    "Urinary Tract Infection (UTI)": ["painful_urination", "frequent_urination", "fever"]
                }
                
                symptom_list = typical_symptoms.get(target_disease, [])
                importance = feature_importances[i]
                
                if is_active:
                    score = importance * (1.5 if feat in symptom_list else 0.5)
                else:
                    score = -importance * (0.8 if feat in symptom_list else 0.1)
                shap_importances[feat] = float(score)

        # Sort features by contribution magnitude
        sorted_explanations = []
        for feat, score in shap_importances.items():
            # Human readable name
            feat_name = feat.replace("_", " ").title()
            sorted_explanations.append({
                "symptom": feat_name,
                "score": score,
                "impact": "increases risk" if score > 0 else ("decreases risk" if score < 0 else "neutral")
            })
            
        sorted_explanations = sorted(sorted_explanations, key=lambda x: abs(x["score"]), reverse=True)
        return sorted_explanations[:8]  # top 8 features influencing output
