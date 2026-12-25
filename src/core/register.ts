import Quill from 'quill';
import CustomAttrBlot from '../blots/size';
import EmojiBlot from '../blots/emoji';
import ImageBlot from '../blots/image';
import LinkBlot from '../blots/link';
import VideoBlot from '../blots/video';
import FileDrop from '../modules/fileDrop';
import ImageDrop from '../modules/imageDrop';
import PlainClipboard from '../modules/plainClipboard';
import { registerEditorTheme } from './theme';

let registered = false;

/** Registers custom blots, modules and theme once per page load. */
export function registerEditorExtensions(): void {
  if (registered) return;
  registered = true;

  Quill.debug('error');
  registerEditorTheme();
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
