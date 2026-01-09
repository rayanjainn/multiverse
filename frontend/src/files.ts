export const files = {
  "index.js": {
    file: {
      contents: `
                import express from 'express';
                const app = express();
                app.get('/', (req, res) => {
                    res.send('Hello World!');
                });
                app.listen(3001, () => {
                    console.log('Listening on port 3001');
                });
            `,
    },
  },
  "package.json": {
    file: {
      contents: `
        {
            "name": "my-app",
            "version": "1.0.0",
            "main": "index.js",
            "scripts": {
                "dev": "node index.js"
            },
            "type" : "module",
            "dependencies" : {
                "express" : "^4.18.2"
            }
        }   
        `,
    },
  },
};
