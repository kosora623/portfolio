---
slug: pikkles
title: スクラップブック型SNS「Pikkles」
year: 2026
month: 10
tags:
  - code
summary: JPHACKS2026制作物
thumbnailUrl: /works-images/pikkles/pikkles.png
---

学生ハッカソン[JPHACKS2026](https://jphacks.com/)に私、[Kazu](https://github.com/Kazu-BP25122)、[水烏](https://github.com/Mizugarasu)、[しばしばん](https://github.com/shiva3-commits)の4人で出場し、ステッカーメインのSNS「Pikkles」を開発しました。

交換の記録は、サーバーのデータベースではなく2人それぞれのBlueskyのPDSに書き込み、その組を照合して成立させています。位置情報の除去や公開前の確認、Blueskyのブロックの尊重など、安心して日常を出せるようにすることも重視しました。

![](/works-images/pikkles/s3.png)
![](/works-images/pikkles/s4.png)
![](/works-images/pikkles/s5.png)
![](/works-images/pikkles/s6.png)

[→アプリはこちらから](https://pikkles.kosora623.com)

- 言語: TypeScript、Python
- 使用技術: React(Vite)、FastAPI、WebSocket、AT Protocol(Bluesky)、ONNX Runtime(背景除去)
- ホスティング: Vercel、Render
- ソースコード: [GitHub](https://github.com/jphacks/tkb_2621)
 