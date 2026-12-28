/**
 * メンテナンス（改修中）モードの切り替え。ビルド時（サーバー側）だけで評価する。
 *
 * PUBLIC_MAINTENANCE_MODE の値で制御する:
 *   - "true"  : 常に改修中ページを表示
 *   - "false" : 常に通常のサイトを表示
 *   - 未設定  : 通常サイト
 */
const flag: string | undefined = import.meta.env.PUBLIC_MAINTENANCE_MODE;

export const MAINTENANCE_MODE = flag === 'true';
