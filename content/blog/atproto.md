---
title: AT Protocolを使ってみた話
date: 2026-12-21
description: AT Protocolを初めて使って気づいたことのまとめ。
tags:
  - AT Protocol
  - Bluesky
works:
  - pikkles
---

この記事はデジクリ Advent Calendar 2026 21日目の記事です。

デジクリは芝浦工業大学の創作サークルです。
デジクリについて、詳しくは[こちらのサイト](https://digicre.net/)をご覧ください。

同日21日目の記事Part1は、22nd / 五月病さんより「なんか書きます」です。
また、20日目の記事は、23rd / ひもろぎさんの「[\~2026良かった音楽集~](https://note.com/himorogi_2r96/n/n99fd207ee7db)」と21st / ロペさんの「[WiiリモコンでUnityを触る](https://note.com/ropera_88/n/n6f4d0446cb00)」です。

## はじめに

こんにちは、小空です。皆さんはカレーライスは都会風のサラサラカレーが好きですか？それとも田舎風のﾎﾞﾄﾞﾎﾞﾄﾞカレーが好きですか？なぜこんなことを聞いたのかというとですね、特に意味はありません。

さて、10月24日と25日の二日間、私を含む4人でJPHACKSというハッカソンに参加しました。

![HackDay当日の様子1](/blog-images/atproto/IMG_4252.jpg)
![HackDay当日の様子2](/blog-images/atproto/hack.JPG)

チームメンバーの振り返りはこちらです。
https://note.com/shiva_sun48/n/n5ce4ed60544f

ハッカソンで作ったのはPikklesというアプリです。撮った写真や描いた絵をステッカーにして、会った人と交換できるというものです。シール帳としても使えます。

![Pikklesの紹介画像1](/works-images/pikkles/s3.png)
![Pikklesの紹介画像2](/works-images/pikkles/s4.png)
![Pikklesの紹介画像3](/works-images/pikkles/s5.png)
![Pikklesの紹介画像4](/works-images/pikkles/s6.png)

PikklesはAT Protocolを使って作りました。この記事では、作りながら知ったことを書いていきます。

## AT Protocolとは

とはいえ、AT Protocolって何？という人がほとんどだと思うので、まずは公式の説明を引用します。

> **Authenticated Transfer Protocol**（別名**atproto**）は、大規模な分散型ソーシャルウェブアプリケーション用のフェデレーションプロトコルです。
> （[プロトコル概要](https://atproto.com/ja/guides/overview)より）

https://atproto.com/ja

https://github.com/bluesky-social/atproto

ざっくり言うと、SNSを作るための共通ルールです。Blueskyもこのルールに沿って作られたアプリの1つで、ルール自体は誰でも使えるように公開されています。

一番の特徴は、データの置き場所です。XやInstagramなどのSNSでは、投稿もフォローもその会社のサーバーに入っています。AT Protocolでは、ユーザー1人1人が自分のデータ置き場を持っていて、アプリはそこにデータを書き込み、そこから集めたデータを表示するという仕組みです。

![データはどこに入る？](/blog-images/atproto/fig1-pds.png)

だから、Blueskyのアカウントを持っていれば、同じアカウントでほかのAT Protocolのアプリも使えます。Pikklesもその1つです。

## 1. 作ってワクワク

Pikklesを動かすには、ログインして、ステッカーを保存して、それを交換できるようにする必要があります。

### 1-1. まずはログイン

最初に手を付けたのは、Blueskyでログインできるようにすることです。ログインが通ると、こんな画面になります。

![ログイン画面に出たハンドルとDID](/blog-images/atproto/login.png)

ハンドルである`@kosora623.bsky.social` の下に `did:plc:...` という見慣れない文字列が出てきました。これは **DID（Decentralized Identifier）** という、アカウントごとに決まっているIDです。ハンドルは後から変えられますが、DIDは変わりません。なのでアプリの中では、ハンドルではなくDIDで「誰か」を見分けます。

### 1-2. ステッカーをどこに保存する？

ログインできたので、次はステッカーの保存です。

普通のアプリなら自分たちのサーバーに保存するところですが、AT Protocolでは、ユーザーそれぞれのデータ置き場である **PDS（Personal Data Server）** に保存します。Blueskyの投稿やいいねも、ここに1件ずつ記録として入っています。

Pikklesで作ったステッカーも、Blueskyの投稿と同じ場所に入るんです。Pikkles側のサーバーには、ステッカーの画像も交換の記録もほとんど置いていません。

ただ、PDSに自分たちの記録を書く前に、「どんな記録なのか」を自分たちで決めておく必要があります。これが **Lexicon** で、記録の名前や、どんな項目があって何文字までか、などを決めた定義のことです。ステッカーの名前は `com.kosora623.pikkles.sticker` にしました。

### 1-3. 書き込み成功！

名前が決まって、PDSに初めて書き込めたのは1日目の12時半ごろです。確認用の画面で、ステッカーの書き込みと読み戻し、それからサーバーに本人だと示す証明書の取得まで試してみたら、ちゃんと動きました。やったー！

![確認用の画面](/blog-images/atproto/test.png)

書いたのは64×64の小さいテスト画像で、自分のDIDの下に4件並んでいます。

ここまで来て思ったのが、とにかく楽だということです。ログインも保存の場所も最初から用意されているので、アカウント登録の画面もパスワードの管理もいりません。とても便利！

### 1-4. 交換で悩む

ここで問題が発生。自前のDBがあれば「AさんとBさんが交換した」と1行書けば終わりですが、AT Protocolでは他人のPDSに勝手に書き込めません。交換は2人の出来事なのに、1つの記録にまとめられないんですよね。。。

そこで、2人がそれぞれ自分のPDSに「誰と何を交換したか」を書いて、2つの記録が食い違っていなければ成立、という形にしました。

![交換の記録](/blog-images/atproto/fig2-exchange.png)

## 2. 作ったものを公開してみた

### 2-1. 公開の設定でつまずく

ハッカソンが終わったあと、作った7種類のLexiconを公開しました。自分のPDSにLexiconを書き込んで、ドメインのDNSに「Lexiconはこのアカウントにあるよ~」と書いておく、という手順です。

ところが、、、、、確認してみると一部だけ「見つからない」と言われてしまいました。

![公開の確認で、field.member のDNSが見つからず失敗している画面](/blog-images/atproto/error.png)
公開の確認で、field.member のDNSが見つからず失敗している画面

Lexiconの名前は、最後の部分を取って逆順にしたものがDNSの名前になります（`com.kosora623.pikkles.field.member` なら `_lexicon.field.pikkles.kosora623.com`）。しかも親のドメインの設定までは見に行ってくれないので、`field.member` や `binder.page` のように途中にもう1段あるものは、それぞれ別にTXTレコードを用意しないといけませんでした。設定を3つに分けて登録したところ、すべて解決しました。ちゃんちゃん。

![LexiconとDNSの設定](/blog-images/atproto/fig3-dns.png)

### 2-2. 公開したLexiconを見てみる

公開したLexiconは、[Lexicon Garden](https://lexicon.garden/)などのサイトで見られます。

![Lexicon Gardenに並んだPikklesのLexicon](/blog-images/atproto/lexicon.png)
Lexicon Gardenに並んだPikklesのLexicon

ちなみに、Lexicon自体も私のPDSに `com.atproto.lexicon.schema` という記録として入っています。

## 3. 使ってみて思ったこと

Pikklesはハッカソンで作ったアプリなので、いつまで動くか分かりません（ずっと続いてほしいけどね！）。もしサービスを止めても、みんなのステッカーは各自のPDSに残り続けます。同じ形式を読めるアプリさえあれば、そのまま続けることができます！これはAT Protocolならではだなと思いました。

その代わり、交換みたいに2人が関わる処理は、普通のアプリより考えることが多かったです。大変でしたがそのぶん考えるのは楽しかったです！

そして、PikklesはJPHACKSでBluesky賞をいただきました。本当にありがたい...！！！

## おわりに

実は、Blueskyのアカウントを持っている人は、もうAT Protocolのアカウントも持っています。自分のPDSの中身は[PDSls](https://pdsls.dev/)で見られるので、ぜひハンドルを入れてのぞいてみてください。投稿やいいねが1件ずつ記録として並んでいるのが見られます。

そこにPikklesのステッカーが並んだら、私はとてもうれしいです。よかったら触ってみてね~

https://pikkles.kosora623.com

明日の記事は、22nd / つくもさんの「[]()」、「[なんとなく分かった気になれるLeptos入門 〜ブログの話を添えて〜](https://blog.tsukumo.f5.si/post/2026-advent-2.md)」の2本です！

お楽しみに！

### 追記
しばしばんへ。
私は、田舎風のﾎﾞﾄﾞﾎﾞﾄﾞカレー派です。

> [!fold]
> ## 出典・参考
>
> - AT Protocol 公式サイト: https://atproto.com/ja
> - プロトコル概要（AT Protocol 公式）: https://atproto.com/ja/guides/overview
> - 分散システムエンジニアのためのatproto（AT Protocol 公式）: https://atproto.com/ja/articles/atproto-for-distsys-engineers
> - Lexicon（AT Protocol 仕様）: https://atproto.com/specs/lexicon#lexicon-publication-and-resolution
> - bluesky-social/atproto（GitHub）: https://github.com/bluesky-social/atproto
> - Lexicon Garden: https://lexicon.garden/
> - PDSls: https://pdsls.dev/
