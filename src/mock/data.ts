import { getAllWorks } from '@/lib/works';
import { optimizedImage } from '@/lib/thumbnail';
const order = ['pikkles', 'celestime-memories', 'oneday-op', 'tsumiki', 'japaneseculturevideo', 'joya-game-vst', 'seat', 'bookmark-sorter'];
export async function picks() {
  const all = (await getAllWorks()).filter(w => !w.noindex && !w.draft);
  return order.map(s => all.find(w => w.slug === s)!).map(w => ({ ...w, img: optimizedImage(w.thumbnailUrl!)!.src }));
}
/** 全作品（検索に載せない作品と下書きは除く）。画像がなければ img は undefined */
export async function everything() {
  return (await getAllWorks()).filter(w => !w.noindex && !w.draft).map(w => ({ ...w, img: w.thumbnailUrl ? optimizedImage(w.thumbnailUrl)?.src : undefined }));
}
