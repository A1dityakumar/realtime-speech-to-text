    # Realtime Multilingual Speech-to-Text

    ## Requirements
    - Node.js 18+
- NPM
- A Vosk multilingual or Hindi-English model (download from https://alphacephei.com/vosk/models)

    ## Setup

    ### Backend
    ```bash
    cd backend
    npm install
    # Place your model in ./model
    npm start
    ```

    ### Frontend
    ```bash
    cd frontend
    npm install
    npm run dev
    ```

    Then open the displayed localhost URL, allow microphone access, and start speaking (Hindi + English mixed speech will be recognized).

    ## Notes
    - For best results, use the multilingual Vosk model or host Whisper.cpp instead.
    - This project streams audio to a WebSocket backend for realtime STT.
