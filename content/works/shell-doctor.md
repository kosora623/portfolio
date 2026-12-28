---
slug: shell-doctor
title: シェル診断ツール「shell-doctor」
year: 2026
month: 9
tags:
  - code
summary: シェル診断ツール
thumbnailUrl: /works-images/shell-doctor/sd.png
tools:
  - Rust
links:
  - label: GitHub
    url: https://github.com/kosora623/shell-doctor
---

シェルの起動が遅い原因とPATHの問題を見つけるためのコマンドラインツール。Zsh・Bash・Fish・PowerShell に対応しています。

Kiro University Challengeで制作しました。仕様書を先に書いてから実装し、Hooksで保存のたびにテストを自動実行しています。ログの解析部分は、ランダムな入力で不具合を探すプロパティベーステストで確認しました。
