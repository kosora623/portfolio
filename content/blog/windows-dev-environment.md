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
こんにちは、小空です。初記事なので、dotfilesをもとに私のWindows環境の"全て"をお話ししようと思います。 (全て話すとは言ってない)

「Linuxみたいな環境にしたいけど、メイン機をLinuxにするのはちょっと……」という方の参考になれば嬉しいです。

![デスクトップ全体](/blog-images/windows-dev-environment/overview.png)

## そもそも dotfiles とは
 
ツールの設定は `.gitconfig` や `.bashrc` のようなファイルに保存されています。名前が `.`（ドット）で始まるものが多いので、こうした設定ファイルをまとめて **dotfiles** と呼びます。
 
dotfilesを1つのフォルダにまとめてGitHubで管理しておくと、PCを買い替えてもコマンド1つで同じ環境に戻せます。設定を変えた履歴も残るので、いじって壊しても元に戻せますし、他の人のdotfilesを覗いて良い設定をまねすることもできます。

## 環境づくりの方針

環境を作るときに気にしているのは、この3つです。

1. 速いこと
2. メモリをあまり使わないこと
3. キーボードだけで操作できること

CLIメインで爆速かつ軽量な環境を目指しました。

## ターミナルとシェル

ターミナルは **Windows Terminal**、シェルは **PowerShell 7** です。一時期 WezTerm も入れてみたのですが、結局ほとんど開かなくなって、Windows に最初から入っている Windows Terminal に落ち着きました。

### プロンプト：starship

プロンプトは [starship](https://starship.rs/) です。表示するのは今いるフォルダとgit のブランチ名だけに絞っています。

ブランチ名はPowerShell 側で `.git/HEAD` を直接読んで環境変数に入れ、それを表示しています。
こうすると Enter を押してから次のプロンプトが出るまでが約 34ms で、リポジトリの中でも外でもほぼ一瞬です。速い！

仕組みはシンプルで、git のブランチ名は `.git/HEAD` というファイルに書いてあるので、それを直接読んでいるだけです。
 
```text
ref: refs/heads/main
```
 
`.git/HEAD` の中身はこんな1行なので、`refs/heads/` の後ろを取り出せばブランチ名になります。git コマンドを1回も起動しないので速い、というわけです。
 
```powershell
# 今いるフォルダから親へたどって .git を探し、HEAD からブランチ名を取り出す
function Get-GitBranchFast {
    $d = (Get-Location).ProviderPath
    while ($d) {
        $head = Join-Path $d '.git\HEAD'
        if ([IO.File]::Exists($head)) {
            $line = [IO.File]::ReadAllText($head).Trim()
            if ($line -match '^ref: refs/heads/(.+)$') { return $Matches[1] }
            return $line.Substring(0, 7)   # ブランチ以外（特定のコミット）を指しているとき
        }
        $d = [IO.Path]::GetDirectoryName($d)
    }
}
 
# starship はプロンプトを出す直前にこの関数を呼んでくれる
function Invoke-Starship-PreCommand {
    $env:STARSHIP_GIT_BRANCH = Get-GitBranchFast
}
```
 
starship 側では、git 用のモジュールの代わりに、この環境変数を表示するだけです。
 
```toml
[env_var.GIT_BRANCH]
variable = "STARSHIP_GIT_BRANCH"
format = "on [ $env_value]($style) "
```
 
実際の dotfiles では、worktree（`.git` がフォルダではなくファイルになっている場合）にも対応させています。

### PowerShell のプロファイル

プロファイルに重い処理を書くと、ターミナルを開くたびに待たされるので、起動を遅くしないことを一番に考えました。

zoxideは最初に cd したときだけ読み込み、starshipの初期化スクリプトはキャッシュしておいたものを読むだけにしています。あとはPSReadLineの予測補完を一覧表示にして、過去に打ったコマンドを候補に出しています。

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

`ls` や `cat` などの標準コマンドは、Rust製のツールを中心に置き換えています。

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
 
ちょっとしたコーディングは **Neovim** でやっています。プラグインは [lazy.nvim](https://github.com/folke/lazy.nvim) で管理しています。
 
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

**SKK** は、漢字に変換したい部分と送り仮名を、自分で区切って入力する方式です。たとえば「入って」なら `HqTte` のように、大文字で区切りを伝えます。最初は慣れが要りますが、変換の区切りを間違えることがなくなるので、誤変換がぐっと減ります。**AZIK** は、よく使う音を少ないキーで打てるようにしたローマ字の拡張です。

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

無変換で英語入力、変換で日本語入力に切り替えています。Macの「英数」「かな」と同じ感覚で、今どっちのモードかを気にしなくていいのが楽です。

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
 
ウィンドウの管理には、タイル型ウィンドウマネージャーの [GlazeWM](https://github.com/glzr-io/glazewm) を使っています。ウィンドウを開くと、重ならないように画面を自動で分割して並べてくれるので、マウスで並べ直す手間がありません。
 
`Alt` + `HJKL` でフォーカスを移動、`Alt` + `Shift` + `HJKL` でウィンドウを移動します。ウィンドウ同士の隙間は6pxと狭めにして、画面を広く使っています。
 
### ステータスバー
 
上の細いバーは、[Zebar](https://github.com/glzr-io/zebar) のウィジェットを自作しました。ワークスペース、日付と時刻、Wi-Fi・Bluetooth・音量、折りたためるタスクトレイを詰め込んでいます。Windowsのタスクバーは自動で隠しています。
 
### fzf のランチャー
 
`Alt` + `Space` を押すと、fzfを使った自作のランチャーが画面の真ん中に開きます。アプリ、作業中のプロジェクトのフォルダ、Wi-Fi、スリープやシャットダウンを、名前を少し打つだけで呼び出せます。
 
よく開くものほど上に来て、一覧はキャッシュしてあるので、開いた瞬間に候補が出ます。
 
![ランチャー](/blog-images/windows-dev-environment/launch.png)

## 言語環境
 
言語のバージョン管理は [mise](https://mise.jdx.dev/) にまとめました。
 
miseはshimsだけで使っていて、プロファイルで `mise activate` はしていません。Nodeは `lts` のフォルダをPATHに直接入れて、コマンドを打つたびの待ち時間をなくしています。Pythonはグローバルにパッケージを入れず、プロジェクトごとにvenvを作り、ツールは `uv tool` で入れています。

## Windows の軽量化

テレメトリや使わないサービス、自動起動するアプリを止めたら、**アイドル時のメモリ使用率は約 17%**（Windows が使える 30.8GB 中 5.3GB）です。搭載しているのは 32GB ですが、そのうち 1.2GB は内蔵 GPU などのハードウェア用に予約されているので、Windows から使えるのは 30.8GB になります。
設定はすべてスクリプトにしてあり、`apply.ps1` で適用、`revert.ps1` で元に戻せます。

![タスクマネージャーのメモリ使用率](/blog-images/windows-dev-environment/memory-idle.png)

## dotfiles の公開先

ここで紹介した設定は、すべて GitHub で公開しています。気になった人はぜひ覗いてみてください！

**https://github.com/kosora623/dotfiles**

## おわりに

「速く・軽く・キーボードで」を軸に、Windows でもかなり快適な環境になりました。
これからもちょこちょこ手を入れつつ、Linuxでも同じdotfilesを使えるようにしていく予定です。