from flask import Flask, request, jsonify
from flask_cors import CORS
import sys
import os
from pathlib import Path

# Allow importing files from ml/scripts
SCRIPT_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "scripts")
)
if SCRIPT_DIR not in sys.path:
    sys.path.append(SCRIPT_DIR)

from chat_features import extract_chat_features
from scoring_pipeline import OCEANScorer

app = Flask(__name__)

# Allow the React frontend to communicate with the Flask ML API
CORS(app)

scorer = OCEANScorer()


@app.route("/score-personality", methods=["POST"])
def score_personality():
    """
    Accepts statue progress or raw answers and produces psychometric OCEAN profile.
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({
                "success": False,
                "error": "Request body is required"
            }), 400

        statue_progress = data.get("statueProgress")
        ocean_scores = data.get("oceanScores")

        if statue_progress:
            result = scorer.score_statue_answers(statue_progress)
        elif ocean_scores:
            result = scorer.build_full_profile(ocean_scores)
        else:
            return jsonify({
                "success": False,
                "error": "Either 'statueProgress' or 'oceanScores' must be provided"
            }), 400

        return jsonify({
            "success": True,
            "data": result
        })

    except Exception as error:
        print("Scoring error:", error)
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


@app.route("/analyze-chat", methods=["POST"])
def analyze_chat():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "error": "Request body is required"
            }), 400

        chat_history = data.get("chatHistory", [])

        if not isinstance(chat_history, list):
            return jsonify({
                "success": False,
                "error": "chatHistory must be an array"
            }), 400

        scores = extract_chat_features(chat_history)

        return jsonify({
            "success": True,
            "scores": scores
        })

    except Exception as error:
        print("Chat analysis error:", error)

        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ML API running",
        "endpoints": ["/health", "/analyze-chat", "/score-personality"]
    })


if __name__ == "__main__":
    print("Starting PsyQuest ML API...")
    print("API: http://127.0.0.1:5000")

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )