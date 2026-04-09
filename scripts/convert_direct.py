"""
vumichien/wav2vec2-large-xlsr-japanese-hiragana を ONNX に変換
"""
import os
import torch
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

MODEL_NAME = "vumichien/wav2vec2-large-xlsr-japanese-hiragana"
OUTPUT_DIR = "./onnx_output"

def main():
    print("=" * 50)
    print("Wav2Vec2 → ONNX 変換")
    print("=" * 50)
    
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    # モデルとプロセッサをダウンロード
    print(f"\n[1/4] モデルをダウンロード中: {MODEL_NAME}")
    processor = Wav2Vec2Processor.from_pretrained(MODEL_NAME)
    model = Wav2Vec2ForCTC.from_pretrained(MODEL_NAME)
    model.eval()
    
    # プロセッサを保存
    print("\n[2/4] プロセッサを保存中...")
    processor.save_pretrained(OUTPUT_DIR)
    
    # ダミー入力を作成（16kHz, 1秒の音声）
    print("\n[3/4] ONNXに変換中...")
    dummy_input = torch.randn(1, 16000)
    
    # ONNX形式でエクスポート
    torch.onnx.export(
        model,
        dummy_input,
        os.path.join(OUTPUT_DIR, "model.onnx"),
        input_names=["input_values"],
        output_names=["logits"],
        dynamic_axes={
            "input_values": {0: "batch_size", 1: "sequence_length"},
            "logits": {0: "batch_size", 1: "sequence_length"}
        },
        opset_version=14,
        do_constant_folding=True
    )
    
    # config.jsonも保存
    model.config.save_pretrained(OUTPUT_DIR)
    
    print("\n[4/4] 完了！")
    print(f"出力先: {OUTPUT_DIR}/")
    print("\n生成されたファイル:")
    for f in os.listdir(OUTPUT_DIR):
        size = os.path.getsize(os.path.join(OUTPUT_DIR, f)) / (1024*1024)
        print(f"  - {f} ({size:.1f} MB)")
    
    print("\n次のステップ:")
    print("1. https://huggingface.co/new でリポジトリを作成")
    print("2. onnx_output フォルダの中身をアップロード")

if __name__ == "__main__":
    main()
