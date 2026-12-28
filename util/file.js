const fs = require('fs');
const path = require('path');

// imageUrl is stored as a URL path ("/images/..."), so resolve it from the project root
const deleteFile = (filePath) => {
    fs.unlink(path.join(__dirname, '..', filePath), (err) => {
        if (err) {
            console.log(err);
        }
    });
};

exports.deleteFile = deleteFile;
