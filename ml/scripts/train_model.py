import json
import time
from pathlib import Path
import pandas as pd
import numpy as np
import joblib
from sklearn.linear_model import Ridge
from sklearn.multioutput import MultiOutputRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score, mean_squared_error

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "dataset"
MODEL_DIR = BASE_DIR / "model"

SAMPLE_FILE = DATASET_DIR / "ipip_clean_sample.csv"
NORMS_FILE = DATASET_DIR / "ipip_norms.json"

MODEL_FILE = MODEL_DIR / "ocean_model.pkl"
LEGACY_MODEL_FILE = MODEL_DIR / "big_five_model.pkl"
METRICS_FILE = MODEL_DIR / "evaluation_metrics.json"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

TARGET_COLUMNS = [
    "openness_score",
    "conscientiousness_score",
    "extraversion_score",
    "agreeableness_score",
    "neuroticism_score",
]


def train_ocean_regressor():
    t0 = time.time()
    print("Loading clean dataset sample...")
    if not SAMPLE_FILE.exists():
        raise FileNotFoundError(f"Sample file not found: {SAMPLE_FILE}. Run prepare_dataset.py first.")

    df = pd.read_csv(SAMPLE_FILE)
    print(f"Loaded {len(df):,} sample records.")

    feature_columns = [
        col for col in df.columns
        if not col.endswith("_score") and not col.endswith("_mean")
    ]
    print(f"Features: {len(feature_columns)} items ({feature_columns[0]} ... {feature_columns[-1]})")

    X = df[feature_columns]
    y = df[TARGET_COLUMNS]

    # 80/20 Train/Test Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42
    )
    print(f"Training split: {len(X_train):,} samples | Test split: {len(X_test):,} samples")

    # MultiOutput Ridge Regressor
    # Linear composite modeling of Likert scale psychometrics: exact, ultra-fast, robust to collinearity
    print("\nTraining MultiOutput Ridge Regressor...")
    base_estimator = Ridge(alpha=1.0)
    model = MultiOutputRegressor(base_estimator)
    model.fit(X_train, y_train)

    # Predictions on holdout test set
    predictions = model.predict(X_test)

    # Evaluate per-trait metrics
    metrics = {
        "model_type": "MultiOutputRegressor(Ridge(alpha=1.0))",
        "sample_size": len(df),
        "train_size": len(X_train),
        "test_size": len(X_test),
        "overall": {
            "mae": round(float(mean_absolute_error(y_test, predictions)), 4),
            "r2": round(float(r2_score(y_test, predictions)), 4),
            "rmse": round(float(np.sqrt(mean_squared_error(y_test, predictions))), 4),
        },
        "per_trait": {}
    }

    print("\n" + "=" * 55)
    print("EVALUATION METRICS ON HOLDOUT TEST SET (20%)")
    print("=" * 55)
    print(f"{'Trait':25} | {'MAE':8} | {'RMSE':8} | {'R²':8}")
    print("-" * 55)

    for i, target in enumerate(TARGET_COLUMNS):
        trait_name = target.replace("_score", "")
        y_true_trait = y_test.iloc[:, i]
        y_pred_trait = predictions[:, i]

        trait_mae = float(mean_absolute_error(y_true_trait, y_pred_trait))
        trait_rmse = float(np.sqrt(mean_squared_error(y_true_trait, y_pred_trait)))
        trait_r2 = float(r2_score(y_true_trait, y_pred_trait))

        metrics["per_trait"][trait_name] = {
            "mae": round(trait_mae, 4),
            "rmse": round(trait_rmse, 4),
            "r2": round(trait_r2, 4),
        }
        print(f"{trait_name.capitalize():25} | {trait_mae:8.4f} | {trait_rmse:8.4f} | {trait_r2:8.4f}")

    print("-" * 55)
    print(f"{'OVERALL AVERAGE':25} | {metrics['overall']['mae']:8.4f} | {metrics['overall']['rmse']:8.4f} | {metrics['overall']['r2']:8.4f}")
    print("=" * 55)

    # Load population norms if available
    norms = {}
    if NORMS_FILE.exists():
        with open(NORMS_FILE, "r", encoding="utf-8") as f:
            norms = json.load(f)

    # Model bundle
    model_bundle = {
        "model": model,
        "features": feature_columns,
        "targets": TARGET_COLUMNS,
        "norms": norms.get("traits", {}),
        "trained_at": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()),
    }

    # Save to ocean_model.pkl
    joblib.dump(model_bundle, MODEL_FILE, compress=3)
    model_size_kb = MODEL_FILE.stat().st_size / 1024
    print(f"\nModel artifact saved to: {MODEL_FILE} ({model_size_kb:.1f} KB)")

    # Save copy to legacy big_five_model.pkl for seamless backward compatibility
    joblib.dump(model_bundle, LEGACY_MODEL_FILE, compress=3)
    print(f"Updated legacy bundle: {LEGACY_MODEL_FILE} ({model_size_kb:.1f} KB)")

    # Save metrics to json
    with open(METRICS_FILE, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    print(f"Saved evaluation metrics to: {METRICS_FILE}")

    elapsed = time.time() - t0
    print(f"Training completed in {elapsed:.2f}s.")


if __name__ == "__main__":
    train_ocean_regressor()