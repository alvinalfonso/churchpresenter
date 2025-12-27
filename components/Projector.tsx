// This file contains the HTML template for the popup window
// It is injected as a string into the new window.

export const PROJECTOR_HTML_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Projector Output</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Merriweather:wght@400;700&display=swap" rel="stylesheet">
    <style>
        body { margin: 0; padding: 0; overflow: hidden; background-color: black; height: 100vh; width: 100vw; display: flex; justify-content: center; align-items: center; }
        #slide-container { 
            position: relative;
            width: 100vw; 
            height: 100vh; 
            display: flex; 
            flex-direction: column; 
            align-items: center; 
            justify-content: center; 
            text-align: center; 
            padding: 4rem; 
            transition: all 0.3s;
            background-size: cover;
            background-position: center;
        }
        .content-wrapper {
            position: relative;
            z-index: 10;
            max-width: 90%;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
        }
        .fade-in { animation: fadeIn 0.5s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        
        /* Overlay for legibility on images */
        .bg-overlay {
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.4);
            z-index: 1;
        }
    </style>
</head>
<body>
    <div id="slide-container">
        <div class="bg-overlay" id="bg-overlay"></div>
        <div class="content-wrapper" id="content"></div>
    </div>
</body>
</html>
`;
