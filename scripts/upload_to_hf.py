"""
Hugging Faceにアップロード
"""
from huggingface_hub import HfApi, login

REPO_ID = "juujika/wav2vec2-japanese-hiragana-onnx"
LOCAL_DIR = "./onnx_output"

print("Hugging Faceにログインしてください")
login()

api = HfApi()

print(f"\n{REPO_ID} にアップロード中...")
api.upload_folder(
    folder_path=LOCAL_DIR,
    repo_id=REPO_ID,
    repo_type="model"
)

print(f"\n完了！ https://huggingface.co/{REPO_ID}")
