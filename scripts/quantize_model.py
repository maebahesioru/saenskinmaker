"""
ONNXモデルを量子化して軽量化
"""
import os
import onnx
from onnxruntime.quantization import quantize_dynamic, QuantType
from onnxruntime.quantization.shape_inference import quant_pre_process

INPUT_MODEL = "./onnx_output/onnx/model.onnx"
PREPROCESSED_MODEL = "./onnx_output/onnx/model_preprocessed.onnx"
OUTPUT_MODEL = "./onnx_output/onnx/model_quantized.onnx"

print("=" * 50)
print("モデル量子化（軽量化）")
print("=" * 50)

# 元のサイズ
original_size = os.path.getsize(INPUT_MODEL) / (1024 * 1024)
print(f"\n元のモデルサイズ: {original_size:.1f} MB")

# 前処理
print("\n[1/3] 前処理中...")
try:
    quant_pre_process(INPUT_MODEL, PREPROCESSED_MODEL)
    model_to_quantize = PREPROCESSED_MODEL
except Exception as e:
    print(f"前処理スキップ: {e}")
    model_to_quantize = INPUT_MODEL

# 量子化
print("\n[2/3] 量子化中（時間がかかります）...")
try:
    quantize_dynamic(
        model_to_quantize,
        OUTPUT_MODEL,
        weight_type=QuantType.QUInt8,
        extra_options={'MatMulConstBOnly': True}
    )
except Exception as e:
    print(f"MatMulConstBOnlyオプションなしで再試行: {e}")
    quantize_dynamic(
        model_to_quantize,
        OUTPUT_MODEL,
        weight_type=QuantType.QUInt8
    )

# 量子化後のサイズ
quantized_size = os.path.getsize(OUTPUT_MODEL) / (1024 * 1024)
print(f"\n量子化後のサイズ: {quantized_size:.1f} MB")
print(f"削減率: {(1 - quantized_size/original_size) * 100:.1f}%")

# クリーンアップと置き換え
print("\n[3/3] ファイル整理中...")
os.remove(INPUT_MODEL)
if os.path.exists(PREPROCESSED_MODEL):
    os.remove(PREPROCESSED_MODEL)
os.rename(OUTPUT_MODEL, INPUT_MODEL)

print("\n✅ 完了！")
print(f"新しいモデルサイズ: {os.path.getsize(INPUT_MODEL) / (1024 * 1024):.1f} MB")
print("\n次のステップ: py upload_to_hf.py")
