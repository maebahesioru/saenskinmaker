"""
vumichien/wav2vec2-large-xlsr-japanese-hiragana を ONNX に変換するスクリプト
"""
import subprocess
import sys

def main():
    print("=" * 50)
    print("ONNX変換スクリプト")
    print("=" * 50)
    
    # 必要なパッケージをインストール
    print("\n[1/3] 必要なパッケージをインストール中...")
    subprocess.check_call([
        sys.executable, "-m", "pip", "install", 
        "optimum[exporters]", "onnx", "onnxruntime", "transformers", "torch"
    ])
    
    # ONNX変換
    print("\n[2/3] モデルをONNX形式に変換中...")
    print("（これには5-10分かかる場合があります）")
    subprocess.check_call([
        sys.executable, "-m", "optimum.exporters.onnx",
        "--model", "vumichien/wav2vec2-large-xlsr-japanese-hiragana",
        "--task", "automatic-speech-recognition",
        "./onnx_output"
    ])
    
    print("\n[3/3] 変換完了！")
    print("出力先: ./onnx_output/")
    print("\n次のステップ:")
    print("1. https://huggingface.co/new でリポジトリを作成")
    print("2. onnx_output フォルダの中身をアップロード")
    print("3. アプリのモデル名を変更")

if __name__ == "__main__":
    main()
