---
title: Windows開発環境 2026
date: 2026-11-30
description: 速さ・軽さ・キーボード完結を軸にした Windows 環境の紹介。
tags:
  - Windows
  - dotfiles
  - PowerShell
  - Neovim
  - SKK
draft: false # 公開するときに false にする
---

## はじめに
こんにちは、小空です。私の初記事ではdotfilesを元にWindows環境の"全て"をお話ししようかなと思います。 (全て話すとは言ってない)

「Linuxのような環境を作りたいけど、メイン機をLinuxにするのはハードルが高い……」という方の参考になれば嬉しいです。

![デスクトップ全体](/blog-images/windows-dev-environment/overview.png)

## そもそも dotfiles とは
 
Windows でも Mac でも、ツールの設定は `.gitconfig` や `.bashrc` のようなファイルに保存されています。名前が `.`（ドット）で始まるものが多いので、こうした設定ファイルをまとめて **dotfiles** と呼びます。
 
dotfiles を 1 つのフォルダにまとめて GitHub で管理しておくと、
 
- PC を買い替えても、コマンド 1 つで同じ環境に戻せる
- 設定を変えた履歴が残るので、失敗しても元に戻せる
- 他の人の dotfiles を見て、良い設定をまねできる

という、いいことがあります。

## 環境づくりの方針

環境を作るときに考えていることはこの3つです。
- **速さ**
- **メモリ使用率**
- **キーボード完結** 

CLIメインで動作する爆速で軽量な環境を目指しました。

## ターミナルとシェル

ターミナルは **Windows Terminal**、シェルは **PowerShell 7** です。

### プロンプト：starship

プロンプトは [starship](https://starship.rs/) です。表示するのは今いるフォルダとgit のブランチ名だけに絞っています。

ブランチ名はPowerShell 側で `.git/HEAD` を直接読んで環境変数に入れ、それを表示しています。
こうすると Enter を押してから次のプロンプトが出るまでが約 34ms で、リポジトリの中でも外でもほぼ一瞬です。速い！

### PowerShell のプロファイル

プロファイルに重い処理を書くと、ターミナルを開くたびに待たされるので、起動を遅くしないことを一番に考えています。

- **zoxide は遅延読み込み**：最初に `cd` したときだけ準備します
- **starship の準備はキャッシュ**：毎回作り直さず、保存しておいたものを読むだけにしています
- **PSReadLine の予測補完**：過去に打ったコマンドから候補を一覧で出してくれます

よく使う関数はこんな感じです。

```powershell
# zoxide の履歴から fzf で選んで移動
function cdd {
    $target = zoxide query --list | fzf --reverse --height=40% --prompt="Jump to > "
    if ($target) { Set-Location -- $target }
}

# yazi を閉じたときに、そのフォルダへ移動
function y {
    $tmp = [System.IO.Path]::GetTempFileName()
    yazi $args --cwd-file="$tmp"
    $cwd = Get-Content -Path $tmp -ErrorAction SilentlyContinue
    if (-not [String]::IsNullOrEmpty($cwd) -and $cwd -ne $PWD.Path) { Set-Location -- $cwd }
    Remove-Item -Path $tmp -ErrorAction SilentlyContinue
}
```

## CLI ツール

Rust 製を中心に、標準コマンドを置き換えています。

| ツール | 用途 | 使い方 |
| --- | --- | --- |
| [eza](https://github.com/eza-community/eza) | `ls` の代わり | `ls` / `ll` / `lt` |
| [bat](https://github.com/sharkdp/bat) | `cat` の代わり | `cat`、全部表示は `b` |
| [zoxide](https://github.com/ajeetdsouza/zoxide) | 賢い `cd` | `cd dot` で `~/dotfiles`  |
| [fzf](https://github.com/junegunn/fzf) | あいまい検索 | `cdd` など |
| [yazi](https://github.com/sxyazi/yazi) | ターミナルのファイラ | `y` |
| [lazygit](https://github.com/jesseduffield/lazygit) | git の TUI | `lg` |
| [delta](https://github.com/dandavison/delta) | git diff の表示 | 自動適用 |
| [ripgrep](https://github.com/BurntSushi/ripgrep) | 高速な grep | `rg` |

![ezaのll実行画面](/blog-images/windows-dev-environment/dotfiles.png)

## エディタ

### Neovim
 
普段のちょっとしたコーディングは **Neovim** を使用しています。プラグイン（追加機能）は [lazy.nvim](https://github.com/folke/lazy.nvim) で管理しています。
 
| キー | 動き |
| --- | --- |
| `Space` → `e` | ファイルツリーを開閉 |
| `Space` → `f` | ファイルを名前で検索 |
| `Ctrl` + `T` | ターミナルを開閉 |
| `F5` | 開いているファイルを実行 |
 
プラグインは使う瞬間に読み込むようにしていて速く起動できるようにしています。
 
### VS Code
 
大きめのプロジェクトや、拡張機能が必要な作業は VS Code を使っています。

## キーボードと日本語入力

### SKK + AZIK

日本語入力は **[CorvusSKK](https://github.com/nathancorvussolis/corvusskk)** に、拡張ローマ字入力の **AZIK** を組み合わせています。

**SKK** は、漢字に変換したい部分と送り仮名を、自分で区切って入力する方式です。たとえば「入って」なら `HaiTte` のように、大文字で区切りを伝えます。最初は慣れが要りますが、変換の区切りを間違えることがなくなるので、誤変換がぐっと減ります。**AZIK** は、よく使う音を少ないキーで打てるようにしたローマ字の拡張です。

| 入力 | 出るもの |
| --- | --- |
| `q` | ん |
| `;` | っ |
| `:` | ー |
| `xa` | しゃ |
| `kk` | きん |
| `@` | カタカナに切り替え |

SKK と AZIK でぶつかるキーは AZIK を優先するようにしています。

### 無変換と変換

- **無変換**：英語入力
- **変換**：日本語入力

と、Mac の「英数」「かな」と同じ感覚で切り替えています。今どちらのモードかを気にしなくていいのが楽です。

### 無変換 + HJKL で矢印キー

AutoHotkey で、無変換を押している間だけ HJKL を矢印キーにしています。どのアプリでもホームポジションのままカーソルを動かせます。

```ahk
#Requires AutoHotkey v2.0

; 無変換キー（vk1D）を押している間だけ有効
#HotIf GetKeyState("vk1D", "P")
h::Left
j::Down
k::Up
l::Right
#HotIf
```

## ウィンドウ管理

タイル型ウィンドウマネージャーの **[GlazeWM](https://github.com/glzr-io/glazewm)** と、ステータスバーの **[Zebar](https://github.com/glzr-io/zebar)** を使っています。ウィンドウを開くと、重ならないように画面を自動で分割して並べてくれるツールです。ウィンドウをマウスで動かして並べる手間がなくなります。

- `Alt` + `HJKL` でフォーカス移動、`Alt` + `Shift` + `HJKL` でウィンドウを移動
- ウィンドウの隙間は 6px と狭めにして、画面を広く使う

### ステータスバー

Zebar のウィジェットは自作しています。ワークスペース、日付と時刻、Wi-Fi・Bluetooth・音量、タスクトレイ（折りたたみ式）を上の細いバーにまとめていて、タスクバーは自動で隠しています。

### fzf のランチャー

`Alt` + `Space` で、fzf を使った自作のランチャーが画面中央に浮かんで開きます。


よく開くものほど上に来るようにしていて、一覧はキャッシュしてあるので、開いた瞬間に候補が出ます。

![ランチャー](/blog-images/windows-dev-environment/launch.png)

## 言語環境

言語のバージョン管理は **[mise](https://mise.jdx.dev/)** にまとめています。


- mise は shims だけで使い、プロファイルで `mise activate` はしていません
- Node は `lts` のフォルダを PATH に直接入れて、コマンドを打つたびの待ちをなくしています
- Python はグローバルにパッケージを入れず、プロジェクトごとに venv、ツールは `uv tool` で入れています

## Windows 本体

### 軽量化

テレメトリや使わないサービス、自動起動するアプリを止めたら、**アイドル時のメモリ使用率は約 17%**（Windows が使える 30.8GB 中 5.3GB）です。搭載しているのは 32GB ですが、そのうち 1.2GB は内蔵 GPU などのハードウェア用に予約されているので、Windows から使えるのは 30.8GB になります。
設定はすべてスクリプトにしてあり、`apply.ps1` で適用、`revert.ps1` で元に戻せます。

![タスクマネージャーのメモリ使用率](/blog-images/windows-dev-environment/memory-idle.png)

## dotfiles

ここで紹介した設定は、すべて GitHub で公開しています。興味のある人は覗いてみてはいかがでしょうか。

**https://github.com/kosora623/dotfiles**


## おわりに

「速く・軽く・キーボードで」を軸に、Windows でもかなり快適な環境になりました。
今後はさらに快適な環境を目指しつつ、Linuxでも同じdotfilesを使えるようにしていく予定です。