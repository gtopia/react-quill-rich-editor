import Quill from 'quill';
import CustomAttrBlot from './size';
import EmojiBlot from './emoji';
import ImageBlot from './image';
import LinkBlot from './link';
import VideoBlot from './video';
import FileDrop from '../modules/fileDrop';
import ImageDrop from '../modules/imageDrop';
import PlainClipboard from '../modules/plainClipboard';
import { registerRichEditorTheme } from '../quill/theme';

let registered = false;

/** Registers all custom Quill blots and modules exactly once per page load. */
export function registerQuillExtensions(): void {
  if (registered) return;
  registered = true;

  Quill.debug('error');
  registerRichEditorTheme();
  Quill.register(EmojiBlot);
  Quill.register(LinkBlot);
  Quill.register(ImageBlot);
  Quill.register(CustomAttrBlot);
  Quill.register(VideoBlot);
  Quill.register('modules/imageDrop', ImageDrop, true);
  Quill.register('modules/fileDrop', FileDrop, true);
  Quill.register(Quill.import('attributors/style/align'), true);
  Quill.register(Quill.import('attributors/style/direction'), true);
  Quill.register('modules/clipboard', PlainClipboard, true);
}
