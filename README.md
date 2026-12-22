# alyndar

スマートフォンから快適に使える、ピルの服用カレンダー SPA です。

## 主な機能

- **自動リピートスケジュール**: ピルの総錠数・偽薬の数・服用開始日をもとに、1ターン終了翌日から次ターンを自動計算します。
- **デフォルト設定**: 全28錠・末尾4錠が偽薬（モーダル内の設定画面から自由に変更可能）。
- **年月ピッカー**: 2000年1月〜2100年12月の任意の年月にすぐ移動できます。
- **左右スワイプ対応**: カレンダー部分を左右にスワイプ（または矢印ボタン・キーボード左右キー）して前月・翌月へ滑らかに移動できます。
- **ローカル自動保存**: 入力した設定はブラウザの `localStorage` に自動保存され、次回アクセス時もそのまま利用できます（ユーザー登録不要）。

## 開発環境のセットアップ（mise）

ツールチェーン（Node.js / pnpm）は [`mise.toml`](./mise.toml) で管理しています。

```bash
# mise で Node.js と pnpm をインストール
mise install

# 依存関係のインストール
pnpm install

# 開発サーバー起動
pnpm dev
```

## コマンド

```bash
pnpm dev           # 開発サーバー起動
pnpm check         # Lint + フォーマットチェック（Biome）
pnpm lint          # Lint のみ実行
pnpm format        # コード自動フォーマット
pnpm typecheck     # 型チェック
pnpm test          # ユニットテスト実行（Vitest）
pnpm build         # 本番ビルド（dist/）
pnpm preview       # 本番ビルドのプレビュー
```

## デプロイ

Vite の `base: './'` を設定しているため、GitHub Pages（サブパス）と Vercel（ルート）の両方にそのまま対応しています。

### GitHub Pages

1. GitHub リポジトリの **Settings → Pages → Source** を **GitHub Actions** に設定します。
2. `main` ブランチへ push すると [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) が実行され、自動デプロイされます。

### Vercel

1. Vercel でリポジトリをインポートします。
2. [`vercel.json`](./vercel.json) により自動でビルド・公開されます（Framework Preset: Vite）。

## ご注意

本アプリは服薬管理の目安を表示するものです。実際の服用方法や休薬期間については、必ず医師・薬剤師の指示に従ってください。
