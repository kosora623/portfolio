---
slug: cn2jp
title: リアルタイム通訳ツール「CN2JP」
year: 2026
month: 8
tags:
  - code
summary: ターミナルで動く通訳ツール
thumbnailUrl: /works-images/cn2jp/cn2jp.png
draft: true
---

マイクから入った中国語の音声を、リアルタイムで日本語に訳す通訳ツールです。

発話の区切りを自動で検出して音声認識と翻訳にかけるため、話し終わるたびに訳が追加されていきます。将来的には多言語対応を考えています。

- 言語: Python
- 使用技術: Textual（画面）、Silero VAD（発話検出）、Groq API（Whisper による音声認識・LLM による翻訳）
- ソースコード: [GitHub](https://github.com/kosora623/CN2JP)
