import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_IMAGE_TYPE, DEFAULT_LINK_PREFIX, DEFAULT_VIDEO_TYPE, MAX_LINK_LENGTH } from '../constants';
import type { RichEditorLocale } from '../locale';
import { Icon, type IconName } from './Icon';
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
  reportError: (message: string) => void;
  onClose: () => void;
  onLinkSubmit: (url: string) => void;
  onImageLinkSubmit: (url: string) => void;
  onVideoLinkSubmit: (url: string) => void;
  onPickImage: () => void;
  onPickVideo: () => void;
  onPickAttachment: () => void;
}

type ImageType = 'image_local' | 'image_link';
type VideoType = 'video_link' | 'video_local';

interface SourceTabsProps {
  name: string;
  groupLabel: string;
  localLabel: string;
  linkLabel: string;
  localIcon: IconName;
  isLocal: boolean;
  onChange: (local: boolean) => void;
}

/** Unified source switch shared by the image and video dialogs. */
function SourceTabs({ name, groupLabel, localLabel, linkLabel, localIcon, isLocal, onChange }: SourceTabsProps) {
  return (
    <div className="rich-editor-source-tabs" role="radiogroup" aria-label={groupLabel}>
      <label className="rich-editor-source-tab">
        <input
          type="radio"
          name={name}
          value="local"
          checked={isLocal}
          onChange={() => onChange(true)}
        />
        <Icon name={localIcon} />
        <span>{localLabel}</span>
      </label>
      <label className="rich-editor-source-tab">
        <input
          type="radio"
          name={name}
          value="link"
          checked={!isLocal}
          onChange={() => onChange(false)}
        />
        <Icon name="link" />
        <span>{linkLabel}</span>
      </label>
    </div>
  );
}

function validateLinkUrl(
  value: string,
  messages: { empty: string; tooLong: string; invalid: string },
  reportError: (message: string) => void,
): boolean {
  if (!value) {
    reportError(messages.empty);
    return false;
  }
  if (value.length > MAX_LINK_LENGTH) {
    reportError(messages.tooLong);
    return false;
  }
  if (!value.includes('//')) {
    reportError(messages.invalid);
    return false;
  }
  return true;
}

/** Insertion dialogs for links, images, videos and attachments. */
export const EditorModals = forwardRef<EditorModalsHandle, EditorModalsProps>(function EditorModals(props, ref) {
  const {
    locale,
    getPopupContainer,
    insertLinkTip,
    insertImageTip,
    insertAttachmentTip,
    insertVideoTip,
    reportError,
    onClose,
    onLinkSubmit,
    onImageLinkSubmit,
    onVideoLinkSubmit,
    onPickImage,
    onPickVideo,
    onPickAttachment,
  } = props;

  const linkInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [curImageType, setCurImageType] = useState<ImageType>(DEFAULT_IMAGE_TYPE);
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
      openVideo: () => {
        setCurVideoType(DEFAULT_VIDEO_TYPE);
        setShowVideoModal(true);
      },
      openImage: () => {
        setCurImageType(DEFAULT_IMAGE_TYPE);
        setShowImageModal(true);
      },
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

  const handleImageModalOk = () => {
    const val = imageInputRef.current?.value.trim() ?? '';
    if (
      !validateLinkUrl(
        val,
        {
          empty: locale.imageUrlEmptyTip,
          tooLong: locale.imageLinkTooLongError,
          invalid: locale.imageUrlFormattingError,
        },
        reportError,
      )
    ) {
      return;
    }
    onImageLinkSubmit(val);
    if (imageInputRef.current) imageInputRef.current.value = '';
    setShowImageModal(false);
    setCurImageType(DEFAULT_IMAGE_TYPE);
    onClose();
  };

  const handleImageModalCancel = () => {
    if (imageInputRef.current) imageInputRef.current.value = '';
    setShowImageModal(false);
    setCurImageType(DEFAULT_IMAGE_TYPE);
    onClose();
  };

  const handleVideoModalOk = () => {
    const val = videoInputRef.current?.value.trim() ?? '';
    if (
      !validateLinkUrl(
        val,
        {
          empty: locale.noVideoUrlErrorTip,
          tooLong: locale.videoLinkTooLongError,
          invalid: locale.videoUrlFormattingError,
        },
        reportError,
      )
    ) {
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

  const renderTip = (tip: boolean | ReactNode | undefined, defaultTip: ReactNode) => {
    if (!tip) return null;
    return <div className="rich-editor-modal-tip">{tip === true ? defaultTip : tip}</div>;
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
        footer={curImageType === 'image_link' ? undefined : null}
        okText={locale.ok}
        cancelText={locale.cancel}
        onOk={handleImageModalOk}
        onCancel={handleImageModalCancel}
        getPopupContainer={getPopupContainer}
      >
        <div className="rich-editor-source-panel">
          <SourceTabs
            name="rich-editor-image-type"
            groupLabel={locale.insertPicture}
            localLabel={locale.localImage}
            linkLabel={locale.imageLink}
            localIcon="image"
            isLocal={curImageType === 'image_local'}
            onChange={(local) => setCurImageType(local ? 'image_local' : 'image_link')}
          />
          <div className="rich-editor-source-content">
            {curImageType === 'image_local' ? (
              <>
                <button
                  type="button"
                  className="rich-editor-btn rich-editor-btn-primary rich-editor-upload-btn"
                  onClick={() => {
                    setShowImageModal(false);
                    onPickImage();
                  }}
                >
                  <Icon name="image" />
                  <span>{locale.selectLocalImage}</span>
                </button>
                {renderTip(insertImageTip, locale.insertImageTip)}
              </>
            ) : (
              <input
                ref={imageInputRef}
                className="rich-editor-modal-input rich-editor-image-url-input"
                type="text"
                placeholder={locale.PleaseEnterTheImagelinkURL}
                aria-label={locale.PleaseEnterTheImagelinkURL}
              />
            )}
          </div>
        </div>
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
          className="rich-editor-btn rich-editor-btn-primary rich-editor-upload-btn"
          onClick={() => {
            setShowAttachmentModal(false);
            onPickAttachment();
          }}
        >
          <Icon name="attachment" />
          <span>{locale.selectLocalFile}</span>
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
        <div className="rich-editor-source-panel">
          <SourceTabs
            name="rich-editor-video-type"
            groupLabel={locale.insertVideo}
            localLabel={locale.localVideo}
            linkLabel={locale.videoLink}
            localIcon="video"
            isLocal={curVideoType === 'video_local'}
            onChange={(local) => setCurVideoType(local ? 'video_local' : 'video_link')}
          />
          <div className="rich-editor-source-content">
            {curVideoType === 'video_local' ? (
              <>
                <button
                  type="button"
                  className="rich-editor-btn rich-editor-btn-primary rich-editor-upload-btn"
                  onClick={() => {
                    setShowVideoModal(false);
                    setCurVideoType(DEFAULT_VIDEO_TYPE);
                    onPickVideo();
                  }}
                >
                  <Icon name="video" />
                  <span>{locale.selectLocalVideo}</span>
                </button>
                {renderTip(insertVideoTip, (
                  <>
                    <span>{locale.rule1}</span>
                    <br />
                    <span>{locale.rule2}</span>
                  </>
                ))}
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
          </div>
        </div>
      </Modal>
    </>
  );
});
