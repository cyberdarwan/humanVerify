import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import pickle

# Load the processed CSV
df = pd.read_csv("new_combined_dataset.csv")

# Split features and labels
X = df.drop('label', axis=1)
y = df['label']

# Train/test split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Train Random Forest
model = RandomForestClassifier(n_estimators=100, max_depth=7, random_state=42)
model.fit(X_train, y_train)

# Evaluate
y_pred = model.predict(X_test)
print(classification_report(y_test, y_pred))

# Save the model
with open("cd_model_adv.pkl", "wb") as f:
    pickle.dump(model, f)

with open("cd_training_data_adv.pkl", "wb") as f:
    pickle.dump((X, y), f)
