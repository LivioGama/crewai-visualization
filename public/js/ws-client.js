export class WSClient {
  constructor(onEvent, onStatus) {
    this.onEvent = onEvent;
    this.onStatus = onStatus;
    this.ws = null;
    this.reconnectDelay = 2000;
    this.connect();
  }

  connect() {
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${proto}//${location.host}/ws`;

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.onStatus(true);
    };

    this.ws.onclose = () => {
      this.onStatus(false);
      setTimeout(() => this.connect(), this.reconnectDelay);
    };

    this.ws.onerror = () => {
      this.ws.close();
    };

    this.ws.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data);
        this.onEvent(event);
      } catch {
        // ignore malformed messages
      }
    };
  }
}
