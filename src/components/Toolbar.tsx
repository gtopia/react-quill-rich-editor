import React, { useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { cx } from '../utils/cx';
import { COLORS, DEFAULT_SIZES } from '../constants';
import { emojiList, resolveEmojiTitle, type BuiltinEmojiItem } from '../data/emojiList';
import { normalizeColor } from '../hooks/useFormatters';
import type {
  CustomEmojiGroup,
  CustomInsertValueConfig,
  CustomLinkConfig,
  EmojiItem,
  Placement,
  ToolbarItem,
} from '../types';
import type { RichEditorLocale } from '../locale';
import { Icon, type IconName } from './Icon';
import { Popover } from './Popover';
import { Tooltip } from './Tooltip';

const EMOJI_COL_SIZE = 10;
const EMOJI_DEFAULT_WIDTH = 24;
const EMOJI_DEFAULT_HEIGHT = 24;
const EMOJI_EXTEND_WIDTH = 74;
const EMOJI_EXTEND_HEIGHT = 74;

function toEmojiRows(items: BuiltinEmojiItem[], columns: number): BuiltinEmojiItem[][] {
  const rows: BuiltinEmojiItem[][] = [];
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));
  return rows;
}

const DefaultEmojiPanel = React.memo(function DefaultEmojiPanel({ locale }: { locale: RichEditorLocale }) {
  const [keyword, setKeyword] = useState('');
  const rows = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    const filtered = query
      ? emojiList.filter((item) => {
          const title = resolveEmojiTitle(item.unicode, locale.emojiLanguage, locale.emojiLabels);
          return (
            title.toLowerCase().includes(query) ||
            item.title.toLowerCase().includes(query) ||
            item.unicode.includes(query)
          );
        })
      : emojiList;
    return toEmojiRows(filtered, EMOJI_COL_SIZE);
  }, [keyword, locale.emojiLanguage, locale.emojiLabels]);

  return (
    <>
      <div className="rich-editor-search rich-editor-emoji-search">
        <input
          type="text"
          value={keyword}
          placeholder={locale.enterKeyWordPlease}
          aria-label={locale.enterKeyWordPlease}
          onChange={(event) => setKeyword(event.target.value)}
        />
        {keyword ? (
          <button
            type="button"
            className="rich-editor-search-clear rich-editor-emoji-clear"
            onClick={() => setKeyword('')}
            aria-label="Clear"
          >
            <Icon name="clear-circle" />
          </button>
        ) : null}
      </div>
      {rows.length ? (
        <div className="rich-editor-emoji-panel">
          {rows.map((row, rowIndex) => (
            <div className="rich-editor-emoji-row" key={`emoji_row_${rowIndex}`}>
              {row.map((item) => {
                const title = resolveEmojiTitle(item.unicode, locale.emojiLanguage, locale.emojiLabels);
                return (
                  <div className="rich-editor-emoji-cell" key={item.title}>
                    <button
                      type="button"
                      className="rich-editor-emoji-item"
                      title={title}
                      aria-label={title}
                      data-emoji={JSON.stringify({ unicode: item.unicode })}
                    >
                      {item.unicode}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : (
        <div className="rich-editor-option-empty rich-editor-emoji-empty">{locale.temporarilyNoData}</div>
      )}
    </>
  );
});

const COLOR_GRID = (colors: string[], type: 'color' | 'background', activeColor: string) => (
  <div className="rich-editor-color-grid">
    {colors.map((color, index) => {
      const active = normalizeColor(color) === activeColor;
      return (
        <div key={`${type}_${index}`} className={cx('rich-editor-color-cell', active && 'active')}>
          <button
            type="button"
            className={`rich-editor-${type}-item`}
            style={{ backgroundColor: color }}
            title={color}
            aria-label={color}
            aria-pressed={active}
            data-color={color}
          />
        </div>
      );
    })}
  </div>
);

const ICON_BY_NAME: Record<string, IconName> = {
  link: 'link',
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  color: 'color',
  background: 'background',
  emoji: 'emoji',
  image: 'image',
  attachment: 'attachment',
  clean: 'clean',
  formatPainter: 'format-painter',
  strike: 'strike',
  blockquote: 'blockquote',
  'code-block': 'code-block',
  code: 'code',
  header: 'header',
  font: 'font',
  video: 'video',
};

const ALIGN_ICONS: Record<string, IconName> = {
  '': 'align-left',
  center: 'align-center',
  right: 'align-right',
  justify: 'align-justify',
};

const LIST_ICONS: Record<string, IconName> = {
  bullet: 'list',
  ordered: 'list-ordered',
};

export interface ToolbarProps {
  toolbar: ToolbarItem[][];
  locale: RichEditorLocale;
  customLink: Record<string, CustomLinkConfig>;
  customInsertValue: Record<string, CustomInsertValueConfig>;
  customEmoji: CustomEmojiGroup[];
  formatPainterActive: boolean;
  popoverPlacement: Placement;
  tooltipPlacement: Placement;
  getPopupContainer?: (node: HTMLElement) => HTMLElement;
  onInsertEmoji: (value: string) => void;
  onFormatColor: (color: string) => void;
  onFormatBackground: (color: string) => void;
  onFormatSize: (size: string) => void;
  onFormatHeader: (header: string) => void;
  onFormatFont: (font: string) => void;
  onInsertValue: (value: string) => void;
  getCurrentSize: () => string | null;
  getCurrentHeader: () => string;
  getCurrentFont: () => string;
  getCurrentColor: () => string;
  getCurrentBackground: () => string;
  onSaveSelectionFormat: () => void;
  onUnsaveSelectionFormat: () => void;
}

function renderCustomEmojiGroup(data: EmojiItem[]): React.ReactNode {
  if (!data?.length) return null;
  return (
    <div className="rich-editor-emoji-panel rich-editor-emoji-panel-extend">
      {data.map((item, index) => {
        const payload = JSON.stringify({
          type: 'customEmoji',
          alt: item.title,
          src: item.url,
          width: EMOJI_DEFAULT_WIDTH,
          height: EMOJI_DEFAULT_HEIGHT,
        });
        return (
          <img
            key={`custom_emoji_${index}`}
            className={cx('rich-editor-emoji-extend-item', item.className)}
            src={item.url}
            width={EMOJI_EXTEND_WIDTH}
            height={EMOJI_EXTEND_HEIGHT}
            alt={item.title}
            title={item.title}
            data-emoji={payload}
          />
        );
      })}
    </div>
  );
}

const CustomEmojiPanel = React.memo(function CustomEmojiPanel({
  groups,
  locale,
  onSelect,
}: {
  groups: CustomEmojiGroup[];
  locale: RichEditorLocale;
  onSelect: (event: MouseEvent<HTMLDivElement>) => void;
}) {
  const [activeTab, setActiveTab] = useState('emoji_default');
  const tabs = useMemo(
    () => [
      { key: 'emoji_default', name: locale.defaultEmoji, content: <DefaultEmojiPanel locale={locale} /> },
      ...groups.map((group, index) => ({
        key: `custom_emoji_${index}`,
        name: group.name,
        content: renderCustomEmojiGroup(group.data),
      })),
    ],
    [groups, locale],
  );
  const active = tabs.find((tab) => tab.key === activeTab) ?? tabs[0];

  return (
    <div className="rich-editor-emoji-tabs">
      <div className="rich-editor-emoji-tabbar" role="tablist">
        {tabs.map((tab) => (
          <button
            type="button"
            role="tab"
            key={tab.key}
            aria-selected={tab.key === active.key}
            className={cx('rich-editor-emoji-tab', tab.key === active.key && 'active')}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.name}
          </button>
        ))}
      </div>
      <div className="rich-editor-emoji-tabcontent" onClick={onSelect}>
        {active.content}
      </div>
    </div>
  );
});

/** Toolbar rendered as React elements and bridged to Quill's native toolbar module. */
export const Toolbar = React.memo(function Toolbar({
  toolbar,
  locale,
  customLink,
  customInsertValue,
  customEmoji,
  formatPainterActive,
  popoverPlacement,
  tooltipPlacement,
  getPopupContainer,
  onInsertEmoji,
  onFormatColor,
  onFormatBackground,
  onFormatSize,
  onFormatHeader,
  onFormatFont,
  onInsertValue,
  getCurrentSize,
  getCurrentHeader,
  getCurrentFont,
  getCurrentColor,
  getCurrentBackground,
  onSaveSelectionFormat,
  onUnsaveSelectionFormat,
}: ToolbarProps) {
  // One shared popover state keeps panels mutually exclusive and closes them on selection.
  const [openPopover, setOpenPopover] = useState<string | null>(null);
  const [curSize, setCurSize] = useState<string | null>(null);
  const [curHeader, setCurHeader] = useState('');
  const [curFont, setCurFont] = useState('');
  const [curColor, setCurColor] = useState('');
  const [curBackground, setCurBackground] = useState('');
  const [ivSearchValue, setIvSearchValue] = useState('');

  const closePopover = () => {
    setOpenPopover(null);
    setIvSearchValue('');
  };

  const popoverProps = (key: string) => ({
    open: openPopover === key,
    onOpenChange: (open: boolean) => {
      setOpenPopover(open ? key : null);
      if (open) {
        setCurSize(getCurrentSize());
        setCurHeader(getCurrentHeader());
        setCurFont(getCurrentFont());
        setCurColor(getCurrentColor());
        setCurBackground(getCurrentBackground());
      } else {
        setIvSearchValue('');
      }
    },
  });

  const handleEmojiClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-emoji]');
    if (!target) return;
    onInsertEmoji(target.dataset.emoji!);
    closePopover();
  };

  const handleColorClick = (event: MouseEvent<HTMLDivElement>, type: 'color' | 'background') => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-color]');
    if (!target) return;
    if (type === 'color') onFormatColor(target.dataset.color!);
    else onFormatBackground(target.dataset.color!);
    closePopover();
  };

  const handleSizeClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-size]');
    if (!target) return;
    onFormatSize(target.dataset.size!);
    closePopover();
  };

  const handleHeaderClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-header]');
    if (!target) return;
    onFormatHeader(target.dataset.header!);
    closePopover();
  };

  const handleFontClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-font]');
    if (!target) return;
    onFormatFont(target.dataset.font!);
    closePopover();
  };

  const handleInsertValueClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-insert-value]');
    if (!target) return;
    onInsertValue(target.dataset.insertValue!);
    closePopover();
  };

  const getModule = (mType: any, key: string): React.ReactNode => {
    let value: any = mType;
    if (mType && typeof mType === 'object') {
      const objKey = Object.keys(mType)[0];
      value = objKey ? mType[objKey] : undefined;
      mType = objKey;
    }

    // Custom link entries
    if (typeof mType === 'string' && mType in customLink) {
      const config = customLink[mType];
      const btn = (
        <button
          type="button"
          className={cx('rich-editor-action', `ql-${mType}Entry`, config?.className)}
          aria-label={config?.title ?? mType}
        >
          <Icon name="transfer" />
        </button>
      );
      return (
        <Tooltip key={key} title={config?.title} placement={tooltipPlacement} getPopupContainer={getPopupContainer}>
          <div className="rich-editor-item">{btn}</div>
        </Tooltip>
      );
    }

    // Custom insert-value entries
    if (typeof mType === 'string' && mType in customInsertValue) {
      const config = customInsertValue[mType];
      const options = Array.isArray(config?.option) ? config.option : [];
      const filtered = config?.showSearch
        ? options.filter((item) =>
            item.title?.toLowerCase().includes(ivSearchValue.trim().toLowerCase()),
          )
        : options;
      const content = (
        <div onClick={handleInsertValueClick}>
          {config?.showSearch ? (
            <div className="rich-editor-search">
              <input
                type="text"
                value={ivSearchValue}
                placeholder={config.searchPlaceholder || locale.enterKeyWordPlease}
                aria-label={config.searchPlaceholder || locale.enterKeyWordPlease}
                onChange={(e) => setIvSearchValue(e.target.value)}
              />
              {ivSearchValue ? (
                <button
                  type="button"
                  className="rich-editor-search-clear"
                  onClick={() => setIvSearchValue('')}
                  aria-label="Clear"
                >
                  <Icon name="clear-circle" />
                </button>
              ) : null}
            </div>
          ) : null}
          {filtered.length ? (
            <div className="rich-editor-option-list">
              {filtered.map((item, index) => (
                <button
                  type="button"
                  key={`insert_value_${index}`}
                  className="rich-editor-option-item"
                  title={item.title}
                  data-insert-value={JSON.stringify({
                    value: item.value,
                    editable: item.editable ?? config?.editable ?? true,
                  })}
                >
                  {item.title}
                </button>
              ))}
            </div>
          ) : (
            <div className="rich-editor-option-empty">{locale.temporarilyNoData}</div>
          )}
        </div>
      );
      return (
        <Popover
          key={key}
          content={content}
          className="rich-editor-insert-value-popover"
          placement={popoverPlacement}
          getPopupContainer={getPopupContainer}
          {...popoverProps(key)}
        >
          <Tooltip
            title={config?.title}
            placement={tooltipPlacement}
            getPopupContainer={getPopupContainer}
            disabled={openPopover === key}
          >
            <div className="rich-editor-item">
              <button
                type="button"
                className={cx('rich-editor-action', config?.className, openPopover === key && 'open')}
                aria-label={config?.title ?? mType}
              >
                <Icon name="transfer" />
              </button>
            </div>
          </Tooltip>
        </Popover>
      );
    }

    switch (mType) {
      case 'link':
      case 'bold':
      case 'italic':
      case 'underline':
      case 'clean':
      case 'strike':
      case 'blockquote':
      case 'code-block':
      case 'code':
      case 'image':
      case 'attachment':
      case 'video': {
        const titles: Record<string, string> = {
          link: locale.hyperlinks,
          bold: locale.bold,
          italic: locale.italic,
          underline: locale.underline,
          clean: locale.clearFormat,
          strike: locale.strike,
          blockquote: locale.blockquote,
          'code-block': locale.codeBlock,
          code: locale.inlineCode,
          image: locale.insertPicture,
          attachment: locale.insertAttachment,
          video: locale.insertVideo,
        };
        return (
          <Tooltip key={key} title={titles[mType]} placement={tooltipPlacement} getPopupContainer={getPopupContainer}>
            <div className="rich-editor-item">
              <button
                type="button"
                className={cx('rich-editor-action', `ql-${mType}`)}
                aria-label={titles[mType]}
              >
                <Icon name={ICON_BY_NAME[mType]} />
              </button>
            </div>
          </Tooltip>
        );
      }
      case 'formatPainter':
        return (
          <Tooltip key={key} title={locale.brushFormat} placement={tooltipPlacement} getPopupContainer={getPopupContainer}>
            <div className="rich-editor-item">
              <button
                type="button"
                className={cx('rich-editor-action', 'ql-formatPainter', formatPainterActive && 'ql-active')}
                aria-pressed={formatPainterActive}
                aria-label={locale.brushFormat}
                onClick={formatPainterActive ? onUnsaveSelectionFormat : onSaveSelectionFormat}
              >
                <Icon name="format-painter" />
              </button>
            </div>
          </Tooltip>
        );
      case 'align': {
        const val = typeof value === 'string' ? value : '';
        const titles: Record<string, string> = {
          '': locale.alignLeft,
          center: locale.alignCenter,
          right: locale.alignRight,
          justify: locale.alignJustified,
        };
        return (
          <Tooltip key={key} title={titles[val]} placement={tooltipPlacement} getPopupContainer={getPopupContainer}>
            <div className="rich-editor-item">
              <button
                type="button"
                className="rich-editor-action ql-align"
                value={val}
                aria-label={titles[val]}
              >
                <Icon name={ALIGN_ICONS[val] ?? 'align-left'} />
              </button>
            </div>
          </Tooltip>
        );
      }
      case 'list': {
        const val = typeof value === 'string' ? value : 'bullet';
        const title = val === 'ordered' ? locale.orderedList : locale.unOrderedList;
        return (
          <Tooltip key={key} title={title} placement={tooltipPlacement} getPopupContainer={getPopupContainer}>
            <div className="rich-editor-item">
              <button
                type="button"
                className="rich-editor-action ql-list"
                value={val}
                aria-label={title}
              >
                <Icon name={LIST_ICONS[val] ?? 'list'} />
              </button>
            </div>
          </Tooltip>
        );
      }
      case 'script':
      case 'indent':
      case 'direction': {
        const titles: Record<string, string> =
          mType === 'script'
            ? { super: locale.superSciprt, sub: locale.subScript }
            : mType === 'indent'
              ? { '1': locale.increaseIndent, '-1': locale.decreaseIndent }
              : { rtl: locale.textDirection, ltr: locale.textDirection };
        const title = titles[String(value)] ?? '';
        const icon: IconName =
          mType === 'script'
            ? value === 'super'
              ? 'super'
              : 'sub'
            : mType === 'indent'
              ? value === '-1'
                ? 'indent-decrease'
                : 'indent-increase'
              : 'direction';
        return (
          <Tooltip key={key} title={title} placement={tooltipPlacement} getPopupContainer={getPopupContainer}>
            <div className="rich-editor-item">
              <button
                type="button"
                className={cx('rich-editor-action', `ql-${mType}`)}
                value={value}
                aria-label={title}
              >
                <Icon name={icon} />
              </button>
            </div>
          </Tooltip>
        );
      }
      case 'color': {
        const colors = Array.isArray(value) && value.length ? value : COLORS;
        const panel = COLOR_GRID(colors, 'color', curColor);
        return (
          <Popover
            key={key}
            content={<div onClick={(e) => handleColorClick(e, 'color')}>{panel}</div>}
            className="rich-editor-color-popover"
            placement={popoverPlacement}
            getPopupContainer={getPopupContainer}
            {...popoverProps(key)}
          >
            <Tooltip
              title={locale.fontColor}
              placement={tooltipPlacement}
              getPopupContainer={getPopupContainer}
              disabled={openPopover === key}
            >
              <div className="rich-editor-item">
                <button
                  type="button"
                  className={cx('rich-editor-action', openPopover === key && 'open')}
                  aria-label={locale.fontColor}
                >
                  <Icon name="color" />
                </button>
              </div>
            </Tooltip>
          </Popover>
        );
      }
      case 'background': {
        const colors = Array.isArray(value) && value.length ? value : COLORS;
        const panel = COLOR_GRID(colors, 'background', curBackground);
        return (
          <Popover
            key={key}
            content={<div onClick={(e) => handleColorClick(e, 'background')}>{panel}</div>}
            className="rich-editor-background-popover"
            placement={popoverPlacement}
            getPopupContainer={getPopupContainer}
            {...popoverProps(key)}
          >
            <Tooltip
              title={locale.backgroundColor}
              placement={tooltipPlacement}
              getPopupContainer={getPopupContainer}
              disabled={openPopover === key}
            >
              <div className="rich-editor-item">
                <button
                  type="button"
                  className={cx('rich-editor-action', openPopover === key && 'open')}
                  aria-label={locale.backgroundColor}
                >
                  <Icon name="background" />
                </button>
              </div>
            </Tooltip>
          </Popover>
        );
      }
      case 'header': {
        // Always include the empty option so a heading can be reset to normal text.
        const headers: string[] = Array.isArray(value) && value.length
          ? Array.from(new Set(['', ...value.map(String)]))
          : ['', '1', '2', '3'];
        const headerLabel = (header: string) => {
          if (header === '') return locale.normalText;
          if (header === '1') return locale.heading1;
          if (header === '2') return locale.heading2;
          if (header === '3') return locale.heading3;
          return `${locale.header} ${header}`;
        };
        return (
          <Popover
            key={key}
            content={
              <div className="rich-editor-option-list" onClick={handleHeaderClick}>
                {headers.map((header, index) => (
                  <button
                    type="button"
                    key={`header_${index}`}
                    className={cx('rich-editor-option-item', header === curHeader && 'active')}
                    aria-pressed={header === curHeader}
                    data-header={header}
                  >
                    {headerLabel(header)}
                  </button>
                ))}
              </div>
            }
            className="rich-editor-header-popover"
            placement={popoverPlacement}
            getPopupContainer={getPopupContainer}
            {...popoverProps(key)}
          >
            <Tooltip
              title={locale.header}
              placement={tooltipPlacement}
              getPopupContainer={getPopupContainer}
              disabled={openPopover === key}
            >
              <div className="rich-editor-item">
                <button
                  type="button"
                  className={cx('rich-editor-action', openPopover === key && 'open')}
                  aria-label={locale.header}
                >
                  <Icon name="header" />
                </button>
              </div>
            </Tooltip>
          </Popover>
        );
      }
      case 'font': {
        const fonts: string[] = Array.isArray(value) && value.length
          ? Array.from(new Set(['', ...value.map(String)]))
          : ['', 'serif', 'monospace'];
        const fontLabel = (font: string) => {
          if (font === '') return locale.defaultFont;
          if (font === 'serif') return locale.fontSerif;
          if (font === 'monospace') return locale.fontMonospace;
          return font;
        };
        return (
          <Popover
            key={key}
            content={
              <div className="rich-editor-option-list" onClick={handleFontClick}>
                {fonts.map((font, index) => (
                  <button
                    type="button"
                    key={`font_${index}`}
                    className={cx('rich-editor-option-item', font === curFont && 'active')}
                    aria-pressed={font === curFont}
                    data-font={font}
                    style={{ fontFamily: font || undefined }}
                  >
                    {fontLabel(font)}
                  </button>
                ))}
              </div>
            }
            className="rich-editor-font-popover"
            placement={popoverPlacement}
            getPopupContainer={getPopupContainer}
            {...popoverProps(key)}
          >
            <Tooltip
              title={locale.fontFamily}
              placement={tooltipPlacement}
              getPopupContainer={getPopupContainer}
              disabled={openPopover === key}
            >
              <div className="rich-editor-item">
                <button
                  type="button"
                  className={cx('rich-editor-action', openPopover === key && 'open')}
                  aria-label={locale.fontFamily}
                >
                  <Icon name="font" />
                </button>
              </div>
            </Tooltip>
          </Popover>
        );
      }
      case 'size': {
        const sizes: string[] = Array.isArray(value) && value.length ? value : DEFAULT_SIZES;
        return (
          <Popover
            key={key}
            content={
              <div className="rich-editor-option-list" onClick={handleSizeClick}>
                {sizes.map((size, index) => {
                  const active = size.trim() === curSize?.trim();
                  return (
                    <button
                      type="button"
                      key={`size_${index}`}
                      className={cx('rich-editor-option-item', active && 'active')}
                      aria-pressed={active}
                      data-size={size}
                      style={{ fontSize: size }}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            }
            className="rich-editor-size-popover"
            placement={popoverPlacement}
            getPopupContainer={getPopupContainer}
            {...popoverProps(key)}
          >
            <Tooltip
              title={locale.fontSize}
              placement={tooltipPlacement}
              getPopupContainer={getPopupContainer}
              disabled={openPopover === key}
            >
              <div className="rich-editor-item">
                <button
                  type="button"
                  className={cx('rich-editor-action', openPopover === key && 'open')}
                  aria-label={locale.fontSize}
                >
                  <Icon name="size" />
                </button>
              </div>
            </Tooltip>
          </Popover>
        );
      }
      case 'emoji': {
        const content = customEmoji.length ? (
          <CustomEmojiPanel groups={customEmoji} locale={locale} onSelect={handleEmojiClick} />
        ) : (
          <div onClick={handleEmojiClick}>
            <DefaultEmojiPanel locale={locale} />
          </div>
        );
        return (
          <Popover
            key={key}
            content={content}
            className="rich-editor-emoji-popover"
            placement={popoverPlacement}
            getPopupContainer={getPopupContainer}
            {...popoverProps(key)}
          >
            <Tooltip
              title={locale.insertEmoji}
              placement={tooltipPlacement}
              getPopupContainer={getPopupContainer}
              disabled={openPopover === key}
            >
              <div className="rich-editor-item">
                <button
                  type="button"
                  className={cx('rich-editor-action', openPopover === key && 'open')}
                  aria-label={locale.insertEmoji}
                >
                  <Icon name="emoji" />
                </button>
              </div>
            </Tooltip>
          </Popover>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="rich-editor-toolbar" role="toolbar">
      {toolbar.map((group, index) => {
        if (Array.isArray(group)) {
          return (
            <div className="rich-editor-toolbar-group" key={`toolbar_${index}`}>
              {group.map((item, subIndex) => getModule(item, `toolbar_${index}_${subIndex}`))}
            </div>
          );
        }
        return getModule(group, `toolbar_${index}`);
      })}
    </div>
  );
});
