/**
 * Targeted runtime polyfills for Android 8.0 stock WebView (Chrome ~58-61)
 * without requiring any Google Play Services or WebView updates.
 * Must be imported FIRST in src/main.tsx.
 */

const g: any =
  typeof globalThis !== 'undefined'
    ? globalThis
    : typeof window !== 'undefined'
      ? window
      : typeof self !== 'undefined'
        ? self
        : {};

if (typeof g.globalThis === 'undefined') {
  g.globalThis = g;
}

// Object.hasOwn (Chrome 93+)
if (typeof Object.hasOwn !== 'function') {
  Object.defineProperty(Object, 'hasOwn', {
    value: function (obj: object, prop: PropertyKey) {
      return Object.prototype.hasOwnProperty.call(obj, prop);
    },
    configurable: true,
    writable: true,
  });
}

// Object.fromEntries (Chrome 73+)
if (typeof Object.fromEntries !== 'function') {
  Object.defineProperty(Object, 'fromEntries', {
    value: function (entries: Iterable<readonly [PropertyKey, any]>) {
      const obj: Record<PropertyKey, any> = {};
      for (const pair of entries) {
        if (pair != null) {
          obj[pair[0]] = pair[1];
        }
      }
      return obj;
    },
    configurable: true,
    writable: true,
  });
}

// String.prototype.replaceAll (Chrome 85+)
if (typeof String.prototype.replaceAll !== 'function') {
  Object.defineProperty(String.prototype, 'replaceAll', {
    value: function (search: string | RegExp, replacement: string | ((...args: any[]) => string)) {
      const str = String(this);
      if (search instanceof RegExp) {
        if (!search.global) {
          throw new TypeError('replaceAll must be called with a global RegExp');
        }
        return str.replace(search, replacement as any);
      }
      return str.split(String(search)).join(String(replacement));
    },
    configurable: true,
    writable: true,
  });
}

// Array.prototype.at (Chrome 92+)
if (typeof Array.prototype.at !== 'function') {
  Object.defineProperty(Array.prototype, 'at', {
    value: function (n: number) {
      const len = this.length >>> 0;
      let idx = Math.trunc(n) || 0;
      if (idx < 0) idx += len;
      if (idx < 0 || idx >= len) return undefined;
      return this[idx];
    },
    configurable: true,
    writable: true,
  });
}

// String.prototype.at (Chrome 92+)
if (typeof String.prototype.at !== 'function') {
  Object.defineProperty(String.prototype, 'at', {
    value: function (n: number) {
      const str = String(this);
      let idx = Math.trunc(n) || 0;
      if (idx < 0) idx += str.length;
      if (idx < 0 || idx >= str.length) return undefined;
      return str.charAt(idx);
    },
    configurable: true,
    writable: true,
  });
}

// Promise.prototype.finally (Chrome 63+)
if (typeof Promise !== 'undefined' && typeof Promise.prototype.finally !== 'function') {
  Object.defineProperty(Promise.prototype, 'finally', {
    value: function (callback: (() => any) | undefined) {
      const P = this.constructor;
      return this.then(
        (value: any) => P.resolve(callback ? callback() : undefined).then(() => value),
        (reason: any) =>
          P.resolve(callback ? callback() : undefined).then(() => {
            throw reason;
          })
      );
    },
    configurable: true,
    writable: true,
  });
}

// Promise.allSettled (Chrome 76+)
if (typeof Promise !== 'undefined' && typeof (Promise as any).allSettled !== 'function') {
  (Promise as any).allSettled = function (promises: Iterable<any>) {
    return Promise.all(
      Array.from(promises, (p) =>
        Promise.resolve(p).then(
          (value) => ({ status: 'fulfilled', value }),
          (reason) => ({ status: 'rejected', reason })
        )
      )
    );
  };
}

// Promise.withResolvers (Chrome 119+)
if (typeof Promise !== 'undefined' && typeof (Promise as any).withResolvers !== 'function') {
  (Promise as any).withResolvers = function () {
    let resolve!: (value: any) => void;
    let reject!: (reason?: any) => void;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

// queueMicrotask (Chrome 71+)
if (typeof g.queueMicrotask !== 'function') {
  g.queueMicrotask = function (cb: () => void) {
    Promise.resolve()
      .then(cb)
      .catch((err) => {
        setTimeout(() => {
          throw err;
        }, 0);
      });
  };
}

// structuredClone fallback (Chrome 98+)
if (typeof g.structuredClone !== 'function') {
  g.structuredClone = function (value: any) {
    if (value === undefined) return undefined;
    if (value instanceof Uint8Array) return new Uint8Array(value);
    if (value instanceof ArrayBuffer) return value.slice(0);
    return JSON.parse(JSON.stringify(value));
  };
}

// Blob.prototype.arrayBuffer & Blob.prototype.text (Chrome 76+)
if (typeof Blob !== 'undefined') {
  if (typeof (Blob.prototype as any).arrayBuffer !== 'function') {
    Object.defineProperty(Blob.prototype, 'arrayBuffer', {
      value: function () {
        return new Promise<ArrayBuffer>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as ArrayBuffer);
          reader.onerror = () => reject(reader.error || new Error('Failed to read Blob as ArrayBuffer'));
          reader.readAsArrayBuffer(this);
        });
      },
      configurable: true,
      writable: true,
    });
  }
  if (typeof (Blob.prototype as any).text !== 'function') {
    Object.defineProperty(Blob.prototype, 'text', {
      value: function () {
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(reader.error || new Error('Failed to read Blob as text'));
          reader.readAsText(this);
        });
      },
      configurable: true,
      writable: true,
    });
  }
}

// AbortController / AbortSignal minimal polyfill (Chrome 66+)
if (typeof g.AbortController === 'undefined') {
  class PolyfillAbortSignal {
    aborted = false;
    reason: any = undefined;
    onabort: ((ev: any) => void) | null = null;
    private listeners: Array<{
      type: string;
      listener: (ev: any) => void;
      once?: boolean;
    }> = [];

    addEventListener(type: string, listener: (ev: any) => void, options?: { once?: boolean } | boolean) {
      if (type !== 'abort' || typeof listener !== 'function') return;
      const once = typeof options === 'object' && Boolean(options?.once);
      this.listeners.push({ type, listener, once });
    }

    removeEventListener(type: string, listener: (ev: any) => void) {
      this.listeners = this.listeners.filter((l) => !(l.type === type && l.listener === listener));
    }

    dispatchEvent(event: any) {
      if (typeof this.onabort === 'function') {
        this.onabort(event);
      }
      const copy = this.listeners.slice();
      for (const entry of copy) {
        if (entry.type === 'abort') {
          entry.listener(event);
          if (entry.once) {
            this.removeEventListener(entry.type, entry.listener);
          }
        }
      }
      return true;
    }
  }

  class PolyfillAbortController {
    signal: PolyfillAbortSignal;
    constructor() {
      this.signal = new PolyfillAbortSignal();
    }
    abort(reason?: any) {
      if (this.signal.aborted) return;
      this.signal.aborted = true;
      this.signal.reason = reason;
      this.signal.dispatchEvent({ type: 'abort' });
    }
  }

  g.AbortSignal = PolyfillAbortSignal;
  g.AbortController = PolyfillAbortController;
}

// Element.prototype.replaceChildren (Chrome 86+)
if (typeof Element !== 'undefined' && typeof (Element.prototype as any).replaceChildren !== 'function') {
  Object.defineProperty(Element.prototype, 'replaceChildren', {
    value: function (...nodes: Array<Node | string>) {
      while (this.firstChild) {
        this.removeChild(this.firstChild);
      }
      for (const node of nodes) {
        this.appendChild(typeof node === 'string' ? document.createTextNode(node) : node);
      }
    },
    configurable: true,
    writable: true,
  });
}

// Safe DOMException constructor fallback for older WebViews
try {
  new DOMException('test', 'AbortError');
} catch {
  const OriginalDOMException = g.DOMException;
  g.DOMException = function (message?: string, name?: string) {
    const err = new Error(message || '') as any;
    err.name = name || 'Error';
    if (OriginalDOMException && OriginalDOMException.prototype) {
      Object.setPrototypeOf(err, OriginalDOMException.prototype);
    }
    return err;
  };
}
