import pandas as pd
import joblib

from pathlib import Path
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.multioutput import MultiOutputRegressor
from sklearn.metrics import mean_absolute_error, r2_score

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "dataset"
MODEL_DIR = BASE_DIR / "model"

input_file = DATASET_DIR / "ipip_cleaned.csv"
model_file = MODEL_DIR / "big_five_model.pkl"

MODEL_DIR.mkdir(exist_ok=True)

# Load dataset
df = pd.read_csv(input_file)

# Input features
feature_columns = [
    col for col in df.columns
    if col.endswith("_score") is False
]

# Use the 50 questionnaire responses as features
X = df[feature_columns]

# Big Five targets
target_columns = [
    "extraversion_score",
    "neuroticism_score",
    "agreeableness_score",
    "conscientiousness_score",
    "openness_score",
]

y = df[target_columns]

# Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42
)

print(f"Training samples: {len(X_train)}")
print(f"Testing samples: {len(X_test)}")

# Random Forest
model = MultiOutputRegressor(
    RandomForestRegressor(
        n_estimators=100,
        max_depth=12,
        random_state=42,
        n_jobs=-1
    )
)

print("\nTraining model...")

model.fit(X_train, y_train)

print("Training complete.")

# Predictions
predictions = model.predict(X_test)

# Evaluation
mae = mean_absolute_error(y_test, predictions)
r2 = r2_score(y_test, predictions)

print("\nMODEL RESULTS")
print("-------------------------")
print(f"Mean Absolute Error: {mae:.2f}")
print(f"R² Score: {r2:.4f}")

# Save model
joblib.dump(
    {
        "model": model,
        "features": feature_columns,
        "targets": target_columns,
    },
    model_file
)

print(f"\nModel saved to:")
print(model_file)