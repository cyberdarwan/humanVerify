class UserTracking {
    constructor() {
      this.userData = {
        behavior: {
          mouse: [],
          clicks: [],
          scroll: [],
          typing: [],
        },
        fingerprint: {},
      };
      this.startTime = Date.now();
      this.lastKeyPressTime = null;
      this.setupListeners();
      this.collectFingerprint();
      this.startPeriodicDataSend();
    }
  
    // Function to set up event listeners for different interactions
    setupListeners() {
      // Mouse movement tracking
      document.addEventListener("mousemove", (e) => {
        this.trackMouseMove(e);
      });
  
      // Click tracking
      document.addEventListener("mousedown", (e) => {
        this.trackClick(e);
      });
  
      // Scroll tracking
      document.addEventListener("scroll", (e) => {
        this.trackScroll(e);
      });
  
      // Typing tracking
      document.addEventListener("keydown", (e) => {
        this.trackTyping(e);
      });
    }
  
    // Function to track mouse movements
    trackMouseMove(event) {
      const movement = {
        x: event.clientX, // X-coordinate of the mouse
        y: event.clientY, // Y-coordinate of the mouse
        t: Date.now() - this.startTime, // Elapsed time since the start
        vx: event.movementX, // Mouse movement in the X-axis
        vy: event.movementY, // Mouse movement in the Y-axis
      };
      this.userData.behavior.mouse.push(movement);
    }
  
    // Function to track clicks
    trackClick(event) {
      const click = {
        x: event.clientX, // X-coordinate of the click
        y: event.clientY, // Y-coordinate of the click
        t: Date.now() - this.startTime, // Elapsed time since the start
        button: event.button, // Which button was pressed
      };
      this.userData.behavior.clicks.push(click);
    }
  
    // Function to track scrolling
    trackScroll(event) {
      const scroll = {
        x: window.scrollX, // Horizontal scroll position
        y: window.scrollY, // Vertical scroll position
        t: Date.now() - this.startTime, // Elapsed time since the start
      };
      this.userData.behavior.scroll.push(scroll);
    }
  
    // Function to track typing and calculate delay
    trackTyping(event) {
      const currentTime = Date.now();
      const delay =
        this.lastKeyPressTime !== null
          ? currentTime - this.lastKeyPressTime
          : 0; // Calculate delay since the last key press
      this.lastKeyPressTime = currentTime; // Update the last key press time
      const type = {
        key: event.key, // Key pressed
        code: event.code, // Key code
        t: currentTime - this.startTime, // Elapsed time since the start
        delay: delay, // Delay since last key press
      };
      this.userData.behavior.typing.push(type);
    }
  
    // Function to collect user fingerprint data
    collectFingerprint() {
      this.userData.fingerprint = {
        userAgent: navigator.userAgent, // User agent
        screen: {
          width: screen.width, // Screen width
          height: screen.height, // Screen height
        },
        plugins: this.getPluginList(),
        webgl: this.getWebGLInfo(),
        fonts: this.getFontList(),
      };
    }
  
    // Function to get the plugin list
    getPluginList() {
      const pluginList = [];
      for (let i = 0; i < navigator.plugins.length; i++) {
        pluginList.push(navigator.plugins[i].name);
      }
      return pluginList;
    }
  
    // Function to get WebGL info
    getWebGLInfo() {
      try {
        const canvas = document.createElement("canvas");
        const gl =
          canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
        if (!gl) return null;
  
        const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
        return {
          vendor: gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL),
          renderer: gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL),
        };
      } catch (e) {
        return null;
      }
    }
      async getFontList() {
      const fontCheck = new Set([
        'monospace', 'sans-serif', 'serif',
        'Arial', 'Arial Black', 'Courier New',
        'Times New Roman', 'Comic Sans MS'
      ]);
      
      const available = new Set();
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      for (const font of fontCheck) {
        context.font = '72px ' + font;
        if (context.measureText('a').width !== context.measureText('b').width) {
          available.add(font);
        }
      }
      
      return Array.from(available);
    }
    
  
    // Function to send the data to the backend
    async sendData() {
      try {
        const response = await fetch("http://127.0.0.1:5000/api/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(this.userData),
        });
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result = await response.json();
      } catch (error) {
        console.error("Error sending data:", error);
      }
    }
  
    // Function to start sending data periodically
    startPeriodicDataSend() {
      setInterval(() => {
        this.sendData();
      }, 5000); // Send data every 5 seconds
    }
  }
  
  // Create an instance of UserTracking to start tracking
  new UserTracking();