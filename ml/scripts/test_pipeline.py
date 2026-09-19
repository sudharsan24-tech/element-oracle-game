import unittest
import json
import math
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "dataset"
MODEL_DIR = BASE_DIR / "model"

import sys
sys.path.append(str(BASE_DIR / "scripts"))
sys.path.append(str(BASE_DIR / "api"))

from scoring_pipeline import OCEANScorer, normal_cdf_percentile, score_to_level
from server import app


class TestOCEANPsychometrics(unittest.TestCase):

    def setUp(self):
        self.scorer = OCEANScorer()

    def test_normal_cdf_percentile(self):
        # Mean should be 50th percentile
        p_mean = normal_cdf_percentile(50.0, 50.0, 10.0)
        self.assertEqual(p_mean, 50.0)

        # 2 std above mean should be >= 97th percentile
        p_high = normal_cdf_percentile(70.0, 50.0, 10.0)
        self.assertGreaterEqual(p_high, 97.0)

        # 2 std below mean should be <= 3rd percentile
        p_low = normal_cdf_percentile(30.0, 50.0, 10.0)
        self.assertLessEqual(p_low, 3.0)

    def test_score_to_level(self):
        self.assertEqual(score_to_level(15), "Very Low")
        self.assertEqual(score_to_level(30), "Low")
        self.assertEqual(score_to_level(50), "Moderate")
        self.assertEqual(score_to_level(70), "High")
        self.assertEqual(score_to_level(90), "Very High")

    def test_neutral_answers(self):
        statue_progress = {
            el: {"questionsAnswered": [{"value": 3}, {"value": 3}]}
            for el in ["water", "ether", "fire", "air", "earth"]
        }
        res = self.scorer.score_statue_answers(statue_progress)

        for trait in ["openness", "conscientiousness", "extraversion", "agreeableness", "neuroticism"]:
            self.assertEqual(res["ocean_scores"][trait], 50.0)
            self.assertGreaterEqual(res["percentiles"][trait], 1.0)
            self.assertLessEqual(res["percentiles"][trait], 99.0)

        self.assertEqual(res["emotional_stability"], 50.0)
        self.assertEqual(res["professional_support"]["urgency"], "Low")

    def test_extreme_answers(self):
        # All 5s
        statue_progress_max = {
            el: {"questionsAnswered": [{"value": 5}, {"value": 5}]}
            for el in ["water", "ether", "fire", "air", "earth"]
        }
        res_max = self.scorer.score_statue_answers(statue_progress_max)
        self.assertEqual(res_max["ocean_scores"]["openness"], 100.0)
        self.assertEqual(res_max["ocean_scores"]["neuroticism"], 100.0)
        self.assertEqual(res_max["emotional_stability"], 0.0)
        # High neuroticism triggers High urgency support recommendation
        self.assertEqual(res_max["professional_support"]["urgency"], "High")

        # All 1s
        statue_progress_min = {
            el: {"questionsAnswered": [{"value": 1}, {"value": 1}]}
            for el in ["water", "ether", "fire", "air", "earth"]
        }
        res_min = self.scorer.score_statue_answers(statue_progress_min)
        self.assertEqual(res_min["ocean_scores"]["openness"], 0.0)
        self.assertEqual(res_min["ocean_scores"]["neuroticism"], 0.0)
        self.assertEqual(res_min["emotional_stability"], 100.0)

    def test_artifacts_exist(self):
        norms_file = DATASET_DIR / "ipip_norms.json"
        self.assertTrue(norms_file.exists(), "ipip_norms.json must exist")

        with open(norms_file, "r") as f:
            norms_data = json.load(f)
        self.assertIn("traits", norms_data)
        self.assertIn("openness", norms_data["traits"])

        model_file = MODEL_DIR / "ocean_model.pkl"
        self.assertTrue(model_file.exists(), "ocean_model.pkl must exist")
        # Must be lightweight (< 1MB)
        self.assertLess(model_file.stat().st_size, 1024 * 1024)

        metrics_file = MODEL_DIR / "evaluation_metrics.json"
        self.assertTrue(metrics_file.exists(), "evaluation_metrics.json must exist")

    def test_flask_api_endpoints(self):
        client = app.test_client()
        r_health = client.get("/health")
        self.assertEqual(r_health.status_code, 200)

        r_score = client.post("/score-personality", json={
            "oceanScores": {
                "openness": 70,
                "conscientiousness": 75,
                "extraversion": 60,
                "agreeableness": 80,
                "neuroticism": 40
            }
        })
        self.assertEqual(r_score.status_code, 200)
        data = r_score.get_json()["data"]
        self.assertIn("dominant_traits", data)
        self.assertIn("composites", data)
        self.assertIn("disclaimer", data)


if __name__ == "__main__":
    unittest.main()
