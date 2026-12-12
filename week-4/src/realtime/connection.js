export const retryDelay = (attempt, random = Math.random) =>
  Math.min(30000, 1000 * 2 ** Math.min(attempt, 5)) * (0.8 + random() * 0.2);

export function connectInventory(url, onSnapshot, onStatus, Socket = window.WebSocket) {
  let socket;
  let timer;
  let stopped = false;
  let attempt = 0;
  let session;
  let version = -1;
  const connect = () => {
    onStatus(attempt ? 'Reconnecting' : 'Connecting');
    socket = new Socket(url);
    socket.onopen = () => {
      attempt = 0;
      onStatus('Connected');
    };
    socket.onmessage = ({ data }) => {
      try {
        const message = JSON.parse(data);
        if (
          message.type !== 'INVENTORY' ||
          typeof message.session !== 'string' ||
          !Number.isInteger(message.version) ||
          message.version < 0 ||
          !message.stocks ||
          typeof message.stocks !== 'object' ||
          !Object.entries(message.stocks).every(
            ([id, stock]) => /^\d+$/.test(id) && Number.isInteger(stock) && stock >= 0,
          )
        )
          return;
        if (session === message.session && message.version <= version) return;
        session = message.session;
        version = message.version;
        onSnapshot(message.stocks);
      } catch {
        /* Ignore malformed messages. */
      }
    };
    socket.onerror = () => socket.close();
    socket.onclose = () => {
      if (stopped) return;
      onStatus('Reconnecting');
      timer = setTimeout(connect, retryDelay(attempt++));
    };
  };
  connect();
  return {
    drop: () =>
      socket?.readyState === 1 && socket.send(JSON.stringify({ type: 'DEV_DROP' })),
    stop: () => {
      stopped = true;
      globalThis.clearTimeout(timer);
      socket.onopen = null;
      socket.onerror = null;
      socket.onclose = null;
      socket.onmessage = null;
      socket.close();
      onStatus('Disconnected');
    },
  };
}
