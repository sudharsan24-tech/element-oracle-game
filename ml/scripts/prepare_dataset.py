import pandas as pd
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "dataset"

input_file = DATASET_DIR / "data-final.csv"
output_file = DATASET_DIR / "ipip_cleaned.csv"

# Read IPIP dataset
df = pd.read_csv(input_file, sep="\t")

print(f"Original records: {len(df)}")

# Keep only unique submissions
if "IPC" in df.columns:
    df = df[df["IPC"] == 1].copy()

# Big Five question groups
traits = {
    "extraversion": [f"EXT{i}" for i in range(1, 11)],
    "neuroticism": [f"EST{i}" for i in range(1, 11)],
    "agreeableness": [f"AGR{i}" for i in range(1, 11)],
    "conscientiousness": [f"CSN{i}" for i in range(1, 11)],
    "openness": [f"OPN{i}" for i in range(1, 11)],
}

# Reverse-scored questions
reverse_items = [
    "EXT2", "EXT4", "EXT6", "EXT8", "EXT10",
    "EST2", "EST4",
    "AGR1", "AGR3", "AGR5", "AGR7",
    "CSN2", "CSN4", "CSN6", "CSN8",
    "OPN2", "OPN4", "OPN6"
]

# Remove invalid responses
all_questions = [q for group in traits.values() for q in group]

for column in all_questions:
    df[column] = pd.to_numeric(df[column], errors="coerce")

df = df.dropna(subset=all_questions)

for column in all_questions:
    df = df[df[column].between(1, 5)]

# Reverse scoring: 1 -> 5, 2 -> 4, etc.
for column in reverse_items:
    df[column] = 6 - df[column]

# Calculate Big Five scores
for trait, columns in traits.items():
    df[trait] = df[columns].mean(axis=1)

    # Convert 1-5 → 0-100
    df[f"{trait}_score"] = ((df[trait] - 1) / 4) * 100

# Keep useful features
score_columns = [
    "extraversion_score",
    "neuroticism_score",
    "agreeableness_score",
    "conscientiousness_score",
    "openness_score",
]

result = df[all_questions + score_columns].copy()

# Save
result.to_csv(output_file, index=False)

print(f"Clean records: {len(result)}")
print(f"Saved to: {output_file}")
print("\nBig Five score ranges:")
print(result[score_columns].describe().loc[["mean", "min", "max"]])