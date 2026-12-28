import { getAllWorks } from '@/lib/works';
import { optimizedImage } from '@/lib/thumbnail';
const order = ['pikkles', 'celestime-memories', 'oneday-op', 'tsumiki', 'japaneseculturevideo', 'joya-game-vst', 'seat', 'bookmark-sorter'];
export async function picks() {
  const all = (await getAllWorks()).filter(w => !w.noindex && !w.draft);
  return order.map(s => all.find(w => w.slug === s)!).map(w => ({ ...w, img: optimizedImage(w.thumbnailUrl!)!.src }));
}
