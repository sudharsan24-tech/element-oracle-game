from flask import Flask, request, jsonify
from flask_cors import CORS
import sys
import os

# Allow importing files from ml/scripts
sys.path.append(
    os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "scripts")
    )
)

from chat_features import extract_chat_features

app = Flask(__name__)

# Allow the React frontend to communicate with the Flask ML API
CORS(app)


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
        "status": "ML API running"
    })


if __name__ == "__main__":
    print("Starting PsyQuest ML API...")
    print("API: http://127.0.0.1:5000")

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )