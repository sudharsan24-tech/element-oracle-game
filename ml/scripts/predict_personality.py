import pandas as pd
import joblib
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_FILE = BASE_DIR / "model" / "big_five_model.pkl"

# Load trained model
bundle = joblib.load(MODEL_FILE)

model = bundle["model"]
features = bundle["features"]
targets = bundle["targets"]


def predict_personality(answers):
    """
    answers = dictionary containing the 50 IPIP question responses.
    Example:
    {
        "EXT1": 4,
        "EXT2": 2,
        ...
    }
    """

    data = {}

    for feature in features:
        data[feature] = answers.get(feature, 3)

    X = pd.DataFrame([data])

    prediction = model.predict(X)[0]

    result = {}

    for trait, score in zip(targets, prediction):
        result[trait] = round(float(score), 2)

    return result


if __name__ == "__main__":

    # Test prediction
    test_answers = {
        feature: 3
        for feature in features
    }

    result = predict_personality(test_answers)

    print("\nPredicted Big Five scores:")
    print("--------------------------")

    for trait, score in result.items():
        print(f"{trait}: {score}")