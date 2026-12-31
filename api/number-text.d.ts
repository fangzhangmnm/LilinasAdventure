/** Ten digits at most, and × 10 to a power below 0.01 and from 10^10 on. */
export declare function numberText(n: number): string;
/** The same where there is little room: whole if that is no more than seven letters, else four digits, and never less than all those in front of the point. */
export declare function shortText(n: number): string;
