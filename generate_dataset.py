import pandas as pd
import numpy as np

# Settings for a robust, realistic dataset
NUM_SAMPLES = 2000
NORMAL_RATIO = 0.7
ATTACK_RATIO = 0.3

num_normal = int(NUM_SAMPLES * NORMAL_RATIO)
num_attack = int(NUM_SAMPLES * ATTACK_RATIO)

# Normal traffic: higher unique_ips, lower requests_per_sec, larger avg_packet_size
normal = pd.DataFrame({
    "requests_per_sec": np.random.randint(5, 60, num_normal),
    "unique_ips": np.random.randint(60, 300, num_normal),
    "avg_packet_size": np.random.randint(500, 1200, num_normal),
    "label": 0
})
# Extra: some high-packet normal for realism
normal_extra = pd.DataFrame({
    "requests_per_sec": np.random.randint(40, 80, 25),
    "unique_ips": np.random.randint(120, 300, 25),
    "avg_packet_size": np.random.randint(900, 1700, 25),
    "label": 0
})

# Attack: low unique_ips, high requests_per_sec, smaller avg_packet_size (simulate bot/automated DoS)
attack = pd.DataFrame({
    "requests_per_sec": np.random.randint(120, 2000, num_attack),
    "unique_ips": np.random.randint(1, 25, num_attack),
    "avg_packet_size": np.random.randint(100, 600, num_attack),
    "label": 1
})
# Edge-case attack: “slow but distributed”, harder for ML
attack_edge = pd.DataFrame({
    "requests_per_sec": np.random.randint(50, 100, 15),
    "unique_ips": np.random.randint(2, 10, 15),
    "avg_packet_size": np.random.randint(150, 700, 15),
    "label": 1
})

# Combine, shuffle, and export
df = pd.concat([normal, normal_extra, attack, attack_edge]).sample(frac=1).reset_index(drop=True)
df.to_csv("traffic_dataset.csv", index=False)
print("✅ Robust synthetic dataset created: traffic_dataset.csv")


