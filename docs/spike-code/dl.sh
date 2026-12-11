set -e
cd models
H=https://huggingface.co
for s in tiny base small; do
 r=onnx-community/whisper-$s; d=$r; mkdir -p $d/onnx
 for f in config.json generation_config.json preprocessor_config.json tokenizer.json tokenizer_config.json added_tokens.json special_tokens_map.json vocab.json merges.txt normalizer.json onnx/encoder_model_int8.onnx onnx/decoder_model_merged_int8.onnx; do
  curl -sfL -o $d/$f $H/$r/resolve/main/$f || echo "missing $r/$f"
 done
done
d=shruti-ur; mkdir -p $d
for f in frontend.onnx encoder.onnx decoder.onnx shruti.json; do curl -sfL -o $d/$f $H/udgamlabs/Shruti-ONNX/resolve/main/ur/onnx/$f; done
