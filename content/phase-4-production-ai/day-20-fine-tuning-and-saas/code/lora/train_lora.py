# PYTHON WALKTHROUGH (the one non-TypeScript file): LoRA / QLoRA with Hugging Face TRL + PEFT.
# Written from the official docs but NOT run here. Treat it as a guided outline.
#   python lora/train_lora.py            LoRA (CPU works, slowly)
#   python lora/train_lora.py --qlora    4-bit QLoRA (needs a supported GPU + bitsandbytes)
import json
import sys
from pathlib import Path

import torch
from datasets import load_dataset
from peft import LoraConfig
from transformers import AutoTokenizer, BitsAndBytesConfig
from trl import SFTConfig, SFTTrainer

MODEL = "Qwen/Qwen3-0.6B"  # small, open; check its license and model card
ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "finetune" / "data"
QLORA = "--qlora" in sys.argv

tokenizer = AutoTokenizer.from_pretrained(MODEL)


def to_prompt_completion(row):
    # Loss is then computed on the answer only, not on the question.
    # Qwen3 has a "thinking" mode; switch it off so training matches predict() below.
    return {
        "prompt": row["messages"][:-1],
        "completion": row["messages"][-1:],
        "chat_template_kwargs": {"enable_thinking": False},
    }


def load(name):
    data = load_dataset("json", data_files=str(DATA / name), split="train")
    return data.map(to_prompt_completion, remove_columns=["messages"])


def predict(model, out_name):
    """Write one answer per eval example, so score.ts can compare before and after."""
    model.eval()
    lines = []
    for row in (DATA / "eval.jsonl").read_text(encoding="utf-8").splitlines():
        messages = json.loads(row)["messages"][:-1]
        inputs = tokenizer.apply_chat_template(
            messages, add_generation_prompt=True, enable_thinking=False,
            return_tensors="pt", return_dict=True,
        ).to(model.device)
        with torch.no_grad():
            output = model.generate(**inputs, max_new_tokens=60, do_sample=False)
        text = tokenizer.decode(output[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True)
        lines.append(json.dumps({"output": text.strip()}))
    (ROOT / "finetune" / out_name).write_text("\n".join(lines) + "\n", encoding="utf-8")


quantization = None
if QLORA:
    quantization = BitsAndBytesConfig(
        load_in_4bit=True, bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True, bnb_4bit_compute_dtype=torch.bfloat16,
    )

trainer = SFTTrainer(
    model=MODEL,
    processing_class=tokenizer,
    train_dataset=load("train.jsonl"),
    eval_dataset=load("eval.jsonl"),
    quantization_config=quantization,
    # r = size of the small matrices, lora_alpha = how strongly they are applied
    peft_config=LoraConfig(r=8, lora_alpha=16, lora_dropout=0.05, target_modules="all-linear", task_type="CAUSAL_LM"),
    args=SFTConfig(
        output_dir=str(ROOT / "lora" / "output"), num_train_epochs=8, per_device_train_batch_size=4,
        learning_rate=1e-4, logging_steps=5, eval_strategy="epoch", save_strategy="no",
        bf16=torch.cuda.is_available() and torch.cuda.is_bf16_supported(),
    ),
)

trainer.model.print_trainable_parameters()  # the trainer has already placed the model on your GPU, if any

with trainer.model.disable_adapter():  # "before": the untouched base model
    predict(trainer.model, "predictions-base.jsonl")

trainer.train()
trainer.save_model()  # saves only the small adapter
predict(trainer.model, "predictions-lora.jsonl")  # "after"
print("Done. Now run: npm run score")
