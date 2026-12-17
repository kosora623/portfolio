---
slug: cn2jp
title: リアルタイム通訳ツール「CN2JP」
year: 2026
month: 8
tags:
  - code
summary: ターミナルで動く通訳ツール
thumbnailUrl: /works-images/preparation.jpg
draft: true
---

マイクから入った中国語の音声を、リアルタイムで日本語に訳す通訳ツールです。

ターミナル上の画面で、左に中国語の原文、右に日本語訳が並んで表示されます。発話の区切りを自動で検出して音声認識と翻訳にかけるため、話し終わるたびに訳が追加されていきます。固有名詞をあらかじめ登録しておくと、認識・翻訳での表記を揃えられます。将来的には多言語に対応させたいと考えています。

- 言語: Python
- 使用技術: Textual（画面）、Silero VAD（発話検出）、Groq API（Whisper による音声認識・LLM による翻訳）
- ソースコード: [GitHub](https://github.com/kosora623/CN2JP)
