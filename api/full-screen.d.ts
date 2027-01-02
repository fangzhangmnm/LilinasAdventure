/** On an iPhone, in the browser, at an address that can go on the home screen: not in somebody else's page, nor a file. */
export declare const homeScreenHelps: () => boolean;
/** Hides the button where the screen is not to be had. `sideways`: asked when the screen is taken; a telephone or tablet then stays on its side, where the system lets a page ask for that. */
export declare function createFullScreen(button: HTMLElement, sideways?: () => boolean, signal?: AbortSignal): {
    leave: () => void;
};
