export const CssSelectors = {
    TREE_ITEM_BULLET: "bullet",
    TREE_ITEM: "item",
    TREE_ITEM_NAME: "name",
    TREE_ITEM_COLLAPSED: "collapsed",
    ACTIVE_FOLDER: "active",
    DIALOG_ITEM_SELECTED: "selected",
} as const;

export type CssSelectors = (typeof CssSelectors)[keyof typeof CssSelectors];
