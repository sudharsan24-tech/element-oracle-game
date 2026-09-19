import json
import zipfile
import time
from pathlib import Path
import pandas as pd

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BASE_DIR / "dataset"
ZIP_FILE = DATASET_DIR / "IPIP-FFM-data-8Nov2018.zip"
CSV_FILE_INSIDE_ZIP = "IPIP-FFM-data-8Nov2018/data-final.csv"
FALLBACK_CSV_FILE = DATASET_DIR / "data-final.csv"

OUTPUT_SAMPLE_FILE = DATASET_DIR / "ipip_clean_sample.csv"
OUTPUT_NORMS_FILE = DATASET_DIR / "ipip_norms.json"

# Big Five question groups (50 items total, 10 per factor)
TRAITS = {
    "extraversion": [f"EXT{i}" for i in range(1, 11)],
    "neuroticism": [f"EST{i}" for i in range(1, 11)],
    "agreeableness": [f"AGR{i}" for i in range(1, 11)],
    "conscientiousness": [f"CSN{i}" for i in range(1, 11)],
    "openness": [f"OPN{i}" for i in range(1, 11)],
}

# Standard IPIP reverse-scored questions
REVERSE_ITEMS = [
    "EXT2", "EXT4", "EXT6", "EXT8", "EXT10",
    "EST2", "EST4",
    "AGR1", "AGR3", "AGR5", "AGR7",
    "CSN2", "CSN4", "CSN6", "CSN8",
    "OPN2", "OPN4", "OPN6"
]

ALL_QUESTIONS = [q for group in TRAITS.values() for q in group]


def load_raw_dataframe():
    """Loads IPIP data either from local zip file or extracted CSV."""
    cols_to_use = ALL_QUESTIONS + (["IPC"] if True else [])
    
    if ZIP_FILE.exists():
        print(f"Reading from archive: {ZIP_FILE.name}...")
        with zipfile.ZipFile(ZIP_FILE) as z:
            with z.open(CSV_FILE_INSIDE_ZIP) as f:
                df = pd.read_csv(f, sep="\t", usecols=cols_to_use)
                return df
    elif FALLBACK_CSV_FILE.exists():
        print(f"Reading from CSV: {FALLBACK_CSV_FILE.name}...")
        return pd.read_csv(FALLBACK_CSV_FILE, sep="\t", usecols=cols_to_use)
    else:
        raise FileNotFoundError(
            f"Neither {ZIP_FILE} nor {FALLBACK_CSV_FILE} found in {DATASET_DIR}."
        )


def clean_and_score(df: pd.DataFrame):
    """Filters data, reverse scores items, and computes 0-100 Big Five trait scores."""
    print(f"Total raw records loaded: {len(df):,}")

    # 1. Deduplicate by IPC (only unique submissions)
    if "IPC" in df.columns:
        df = df[df["IPC"] == 1].copy()
        print(f"After IPC == 1 filter: {len(df):,} records")

    # 2. Convert all question columns to numeric
    for col in ALL_QUESTIONS:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    # 3. Drop missing values across the 50 items
    df = df.dropna(subset=ALL_QUESTIONS)
    print(f"After dropping NaNs: {len(df):,} records")

    # 4. Filter only valid Likert responses (1 to 5)
    for col in ALL_QUESTIONS:
        df = df[df[col].between(1, 5)]
    print(f"After valid 1-5 check: {len(df):,} records")

    # 5. Reverse scoring: 1 -> 5, 2 -> 4, 3 -> 3, 4 -> 2, 5 -> 1
    for col in REVERSE_ITEMS:
        df[col] = 6 - df[col]

    # 6. Calculate Big Five trait scores (both 1-5 scale and 0-100 scale)
    for trait, items in TRAITS.items():
        mean_col = df[items].mean(axis=1)
        df[f"{trait}_mean"] = mean_col
        # Standard Likert to 0-100 conversion: ((mean - 1) / 4) * 100
        df[f"{trait}_score"] = ((mean_col - 1.0) / 4.0) * 100.0

    return df


def compute_population_norms(df: pd.DataFrame) -> dict:
    """Calculates normative mean, std, median, and percentiles for Big Five traits."""
    norms = {
        "dataset_name": "IPIP Big-Five Factor Markers (8 Nov 2018)",
        "total_records_analyzed": int(len(df)),
        "scale": "0-100 normalized",
        "traits": {}
    }

    for trait in TRAITS.keys():
        score_col = df[f"{trait}_score"]
        mean_col = df[f"{trait}_mean"]

        norms["traits"][trait] = {
            "mean": round(float(score_col.mean()), 2),
            "std": round(float(score_col.std()), 2),
            "median": round(float(score_col.median()), 2),
            "p25": round(float(score_col.quantile(0.25)), 2),
            "p75": round(float(score_col.quantile(0.75)), 2),
            "min": round(float(score_col.min()), 2),
            "max": round(float(score_col.max()), 2),
            "raw_item_mean": round(float(mean_col.mean()), 2),
            "raw_item_std": round(float(mean_col.std()), 2)
        }

    # Add emotional stability as inverted neuroticism for convenience
    norms["traits"]["emotional_stability"] = {
        "mean": round(100.0 - norms["traits"]["neuroticism"]["mean"], 2),
        "std": norms["traits"]["neuroticism"]["std"],
        "median": round(100.0 - norms["traits"]["neuroticism"]["median"], 2),
    }

    return norms


def main():
    t0 = time.time()
    DATASET_DIR.mkdir(parents=True, exist_ok=True)

    df_raw = load_raw_dataframe()
    df_clean = clean_and_score(df_raw)

    # Compute population normative statistics
    print("\nComputing population normative statistics across full dataset...")
    norms = compute_population_norms(df_clean)

    with open(OUTPUT_NORMS_FILE, "w", encoding="utf-8") as f:
        json.dump(norms, f, indent=2)
    print(f"Saved population norms to: {OUTPUT_NORMS_FILE}")

    # Display norms
    print("\nPopulation Norms (0-100 scale):")
    print("-" * 50)
    for trait, stats in norms["traits"].items():
        if "std" in stats:
            print(f"  {trait.capitalize():20}: Mean = {stats['mean']:.2f}, Std = {stats['std']:.2f}")

    # Take a 50,000-sample clean subset for fast, repeatable model training
    sample_size = min(50000, len(df_clean))
    print(f"\nSampling {sample_size:,} records for training sample...")
    df_sample = df_clean.sample(n=sample_size, random_state=42)

    score_columns = [f"{trait}_score" for trait in TRAITS.keys()]
    output_columns = ALL_QUESTIONS + score_columns
    df_sample_to_save = df_sample[output_columns].copy()

    df_sample_to_save.to_csv(OUTPUT_SAMPLE_FILE, index=False)
    print(f"Saved clean sample to: {OUTPUT_SAMPLE_FILE} ({sample_size:,} rows)")

    elapsed = time.time() - t0
    print(f"\nPhase 1 dataset preparation finished successfully in {elapsed:.1f}s.")


if __name__ == "__main__":
    main()