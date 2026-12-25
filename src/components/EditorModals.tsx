import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_LINK_PREFIX, DEFAULT_VIDEO_TYPE, MAX_LINK_LENGTH } from '../constants';
import type { RichEditorLocale } from '../locale';
import { Modal } from './Modal';

export interface EditorModalsHandle {
  openLink: (value?: string, fromAction?: boolean) => void;
  closeLink: () => void;
  openVideo: () => void;
  openImage: () => void;
  closeImage: () => void;
  openAttachment: () => void;
}

export interface EditorModalsProps {
  locale: RichEditorLocale;
  getPopupContainer: (node: HTMLElement) => HTMLElement;
  insertLinkTip?: ReactNode;
  insertImageTip?: boolean | ReactNode;
  insertAttachmentTip?: ReactNode;
  insertVideoTip?: boolean | ReactNode;
  supportLocalVideo: boolean;
  supportLocalAttachment: boolean;
  reportError: (message: string) => void;
  onClose: () => void;
  onLinkSubmit: (url: string) => void;
  onVideoLinkSubmit: (url: string) => void;
  onPickImage: () => void;
  onPickVideo: () => void;
  onPickAttachment: () => void;
}

type VideoType = 'video_link' | 'video_local';

/** Insertion dialogs for links, images, videos and attachments. */
export const EditorModals = forwardRef<EditorModalsHandle, EditorModalsProps>(function EditorModals(props, ref) {
  const {
    locale,
    getPopupContainer,
    insertLinkTip,
    insertImageTip,
    insertAttachmentTip,
    insertVideoTip,
    supportLocalVideo,
    supportLocalAttachment,
    reportError,
    onClose,
    onLinkSubmit,
    onVideoLinkSubmit,
    onPickImage,
    onPickVideo,
    onPickAttachment,
  } = props;

  const linkInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [curVideoType, setCurVideoType] = useState<VideoType>(DEFAULT_VIDEO_TYPE);
  const [defaultInputLink, setDefaultInputLink] = useState(DEFAULT_LINK_PREFIX);
  const [linkModalTitle, setLinkModalTitle] = useState('');

  useImperativeHandle(
    ref,
    () => ({
      openLink: (value, fromAction) => {
        setDefaultInputLink(fromAction ? value || DEFAULT_LINK_PREFIX : DEFAULT_LINK_PREFIX);
        setLinkModalTitle(fromAction ? locale.editLink : locale.insertLink);
        setShowLinkModal(true);
      },
      closeLink: () => {
        setShowLinkModal(false);
        setDefaultInputLink(DEFAULT_LINK_PREFIX);
      },
      openVideo: () => setShowVideoModal(true),
      openImage: () => setShowImageModal(true),
      closeImage: () => setShowImageModal(false),
      openAttachment: () => setShowAttachmentModal(true),
    }),
    [locale.editLink, locale.insertLink],
  );

  const handleLinkModalOk = () => {
    const val = linkInputRef.current?.value.trim() ?? '';
    if (!val) {
      reportError(locale.linkEmptyTip);
      return;
    }
    if (val.length > MAX_LINK_LENGTH) {
      reportError(locale.linkToolongError);
      return;
    }
    onLinkSubmit(val);
    setShowLinkModal(false);
    setDefaultInputLink(DEFAULT_LINK_PREFIX);
    onClose();
  };

  const handleLinkModalCancel = () => {
    setShowLinkModal(false);
    setDefaultInputLink(DEFAULT_LINK_PREFIX);
    onClose();
  };

  const handleVideoModalOk = () => {
    const val = videoInputRef.current?.value.trim() ?? '';
    if (!val) {
      reportError(locale.noVideoUrlErrorTip);
      return;
    }
    if (val.length > MAX_LINK_LENGTH) {
      reportError(locale.videoLinkTooLongError);
      return;
    }
    if (!val.includes('//')) {
      reportError(locale.videoUrlFormattingError);
      return;
    }
    onVideoLinkSubmit(val);
    if (videoInputRef.current) videoInputRef.current.value = '';
    setShowVideoModal(false);
    setCurVideoType(DEFAULT_VIDEO_TYPE);
    onClose();
  };

  const handleVideoModalCancel = () => {
    if (videoInputRef.current) videoInputRef.current.value = '';
    setShowVideoModal(false);
    setCurVideoType(DEFAULT_VIDEO_TYPE);
    onClose();
  };

  return (
    <>
      <Modal
        title={linkModalTitle || locale.linkModalTitle}
        className="rich-editor-link-modal"
        open={showLinkModal}
        okText={locale.ok}
        cancelText={locale.cancel}
        onOk={handleLinkModalOk}
        onCancel={handleLinkModalCancel}
        destroyOnClose
        getPopupContainer={getPopupContainer}
      >
        <input
          id="rich-editor-link-input"
          ref={linkInputRef}
          className="rich-editor-modal-input"
          defaultValue={defaultInputLink}
          placeholder={locale.HyperlinkAddress}
          aria-label={locale.HyperlinkAddress}
        />
        {insertLinkTip ? <div className="rich-editor-modal-tip">{insertLinkTip}</div> : null}
      </Modal>

      <Modal
        title={locale.insertPicture}
        className="rich-editor-image-modal"
        open={showImageModal}
        footer={null}
        onCancel={() => {
          setShowImageModal(false);
          onClose();
        }}
        getPopupContainer={getPopupContainer}
      >
        <button
          type="button"
          className="rich-editor-btn rich-editor-btn-primary"
          onClick={() => {
            setShowImageModal(false);
            onPickImage();
          }}
        >
          {locale.selectLocalImage}
        </button>
        {insertImageTip ? (
          <div className="rich-editor-modal-tip">
            {insertImageTip === true ? locale.insertImageTip : insertImageTip}
          </div>
        ) : null}
      </Modal>

      <Modal
        title={locale.insertAttachment}
        className="rich-editor-attachment-modal"
        open={showAttachmentModal}
        footer={null}
        onCancel={() => {
          setShowAttachmentModal(false);
          onClose();
        }}
        getPopupContainer={getPopupContainer}
      >
        <button
          type="button"
          className="rich-editor-btn rich-editor-btn-primary"
          disabled={!supportLocalAttachment}
          onClick={() => {
            setShowAttachmentModal(false);
            onPickAttachment();
          }}
        >
          {locale.selectLocalFile}
        </button>
        {insertAttachmentTip ? <div className="rich-editor-modal-tip">{insertAttachmentTip}</div> : null}
      </Modal>

      <Modal
        title={locale.insertVideo}
        className="rich-editor-video-modal"
        open={showVideoModal}
        footer={curVideoType === 'video_local' ? null : undefined}
        okText={locale.ok}
        cancelText={locale.cancel}
        onOk={handleVideoModalOk}
        onCancel={handleVideoModalCancel}
        getPopupContainer={getPopupContainer}
      >
        <div className="rich-editor-video-type" role="radiogroup">
          {supportLocalVideo ? (
            <label>
              <input
                type="radio"
                name="rich-editor-video-type"
                value="video_local"
                checked={curVideoType === 'video_local'}
                onChange={() => setCurVideoType('video_local')}
              />
              {locale.localVideo}
            </label>
          ) : null}
          <label>
            <input
              type="radio"
              name="rich-editor-video-type"
              value="video_link"
              checked={curVideoType === 'video_link'}
              onChange={() => setCurVideoType('video_link')}
            />
            {locale.videoLink}
          </label>
        </div>
        {curVideoType === 'video_local' ? (
          <>
            <button
              type="button"
              className="rich-editor-btn rich-editor-btn-primary"
              onClick={() => {
                setShowVideoModal(false);
                setCurVideoType(DEFAULT_VIDEO_TYPE);
                onPickVideo();
              }}
            >
              {locale.selectLocalVideo}
            </button>
            {insertVideoTip ? (
              <div className="rich-editor-modal-tip">
                {insertVideoTip === true ? (
                  <>
                    <span>{locale.rule1}</span>
                    <br />
                    <span>{locale.rule2}</span>
                  </>
                ) : (
                  insertVideoTip
                )}
              </div>
            ) : null}
          </>
        ) : (
          <input
            ref={videoInputRef}
            className="rich-editor-modal-input rich-editor-video-url-input"
            type="text"
            placeholder={locale.PleaseEnterTheVideolinkURL}
            aria-label={locale.PleaseEnterTheVideolinkURL}
          />
        )}
      </Modal>
    </>
  );
});
