import os
import pickle
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

# Define symptoms list (features) and disease targets
SYMPTOMS = [
    "fever", "cough", "fatigue", "shortness_of_breath", "body_aches", 
    "headache", "loss_of_taste_or_smell", "sore_throat", "runny_nose", 
    "increased_thirst", "frequent_urination", "increased_hunger", 
    "blurred_vision", "chest_pain", "dizziness", "acid_reflux", 
    "heartburn", "sneezing", "wheezing", "painful_urination"
]

DISEASES = [
    "Influenza (Flu)",
    "COVID-19",
    "Diabetes Mellitus",
    "Hypertension (High Blood Pressure)",
    "Pneumonia",
    "Migraine",
    "Gastroesophageal Reflux Disease (GERD)",
    "Allergic Rhinitis",
    "Asthma",
    "Urinary Tract Infection (UTI)"
]

def generate_synthetic_data(num_samples=3000):
    np.random.seed(42)
    data = []
    
    for _ in range(num_samples):
        # Choose a random disease
        disease_idx = np.random.randint(len(DISEASES))
        disease = DISEASES[disease_idx]
        
        # Initialize symptoms as zeros
        symptoms_vec = {sym: 0 for sym in SYMPTOMS}
        
        # Introduce noise/background symptoms
        for sym in SYMPTOMS:
            if np.random.rand() < 0.05:
                symptoms_vec[sym] = 1
                
        # Set disease-specific symptoms with high probability
        if disease == "Influenza (Flu)":
            for sym in ["fever", "cough", "body_aches", "headache", "runny_nose"]:
                if np.random.rand() < 0.8:
                    symptoms_vec[sym] = 1
        elif disease == "COVID-19":
            for sym in ["fever", "cough", "loss_of_taste_or_smell", "fatigue", "shortness_of_breath"]:
                if np.random.rand() < 0.85:
                    symptoms_vec[sym] = 1
        elif disease == "Diabetes Mellitus":
            for sym in ["increased_thirst", "frequent_urination", "increased_hunger", "fatigue", "blurred_vision"]:
                if np.random.rand() < 0.85:
                    symptoms_vec[sym] = 1
        elif disease == "Hypertension (High Blood Pressure)":
            for sym in ["headache", "dizziness", "chest_pain"]:
                if np.random.rand() < 0.7:
                    symptoms_vec[sym] = 1
        elif disease == "Pneumonia":
            for sym in ["fever", "cough", "shortness_of_breath", "chest_pain", "fatigue"]:
                if np.random.rand() < 0.8:
                    symptoms_vec[sym] = 1
        elif disease == "Migraine":
            for sym in ["headache", "dizziness", "blurred_vision"]:
                if np.random.rand() < 0.85:
                    symptoms_vec[sym] = 1
        elif disease == "GERD":
            for sym in ["acid_reflux", "heartburn", "chest_pain"]:
                if np.random.rand() < 0.9:
                    symptoms_vec[sym] = 1
        elif disease == "Allergic Rhinitis":
            for sym in ["sneezing", "runny_nose", "sore_throat", "fatigue"]:
                if np.random.rand() < 0.8:
                    symptoms_vec[sym] = 1
        elif disease == "Asthma":
            for sym in ["shortness_of_breath", "wheezing", "cough", "chest_pain"]:
                if np.random.rand() < 0.85:
                    symptoms_vec[sym] = 1
        elif disease == "Urinary Tract Infection (UTI)":
            for sym in ["painful_urination", "frequent_urination", "fever"]:
                if np.random.rand() < 0.9:
                    symptoms_vec[sym] = 1
                    
        symptoms_vec["disease"] = disease_idx
        data.append(symptoms_vec)
        
    df = pd.DataFrame(data)
    return df

def train_model():
    print("Generating synthetic symptom data...")
    df = generate_synthetic_data()
    
    X = df[SYMPTOMS]
    y = df["disease"]
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print("Training Random Forest Classifier...")
    model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42)
    model.fit(X_train, y_train)
    
    accuracy = model.score(X_test, y_test)
    print(f"Model trained with validation accuracy: {accuracy:.4f}")
    
    # Save the model components
    output_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(output_dir, "symptom_model.pkl")
    
    model_data = {
        "model": model,
        "features": SYMPTOMS,
        "classes": DISEASES
    }
    
    with open(model_path, "wb") as f:
        pickle.dump(model_data, f)
        
    print(f"Model saved to {model_path}")

if __name__ == "__main__":
    train_model()
