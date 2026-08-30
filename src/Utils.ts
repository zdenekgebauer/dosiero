export class Utils {
    static formatSize(size: number | null) {
        if (size === null) {
            return "";
        }
        if (size < 1024) {
            return size + " B";
        }
        const i = Math.floor(Math.log(size) / Math.log(1024));
        const num = size / Math.pow(1024, i);
        const round = Math.round(num);
        const num2 = round < 10 ? num.toFixed(2) : round;
        return `${num2} ${"kMGTPEZY"[i - 1]}B`;
    }

    static formatDate(date: Date | null) {
        if (date === null) {
            return "";
        }
        return date.toLocaleDateString(undefined, {}) + " " + date.toLocaleTimeString(undefined);
    }
}

export default Utils;
