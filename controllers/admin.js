const Product = require('../models/product');
const { validationResult } = require('express-validator');

const fileHelper = require('../util/file');
const { getPage, getPagination, findPage } = require('../util/pagination');

exports.getAddProduct = (req, res, next) => {
    res.render('admin/edit-product', {
        isAuthenticated: req.session.isLoggedIn,
        pageTitle: 'Add product',
        path: '/admin/add-product',
        editing: false,
        hasError: false,
        errorMessage: null,
        validationErrors: [],
    });
};

exports.postAddProduct = (req, res, next) => {
    const title = req.body.title;
    const price = req.body.price;
    const description = req.body.description;
    const image = req.file;

    if (!image) {
        return res.status(422).render('admin/edit-product', {
            isAuthenticated: req.session.isLoggedIn,
            pageTitle: 'Add product',
            path: '/admin/add-product',
            editing: false,
            hasError: true,
            product: {
                title,
                price,
                description,
            },
            errorMessage: 'Attached file is not an image',
            validationErrors: [],
        });
    }

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(422).render('admin/edit-product', {
            isAuthenticated: req.session.isLoggedIn,
            pageTitle: 'Add product',
            path: '/admin/add-product',
            editing: false,
            hasError: true,
            product: {
                title,
                price,
                description,
            },
            errorMessage: errors.array()[0].msg,
            validationErrors: errors.array(),
        });
    }

    const imageUrl = '/' + image.path;

    // mongoose will just pick the id from req.user object
    const product = new Product({ title, price, description, imageUrl, userId: req.user });
    product
        .save()
        .then((result) => {
            res.redirect('/admin/products');
        })
        .catch((err) => {
            const error = new Error(err);
            error.httpStatusCode = 500;
            return next(error);
        });
};

exports.getEditProduct = (req, res, next) => {
    const editMode = req.query.edit;
    if (!editMode) {
        return res.redirect('/');
    }
    const prodId = req.params.productId;
    Product.findById(prodId)
        .then((product) => {
            // only the user who created the product can see the edit form
            if (!product || product.userId.toString() !== req.user._id.toString()) {
                return res.redirect('/');
            }

            res.render('admin/edit-product', {
                isAuthenticated: req.session.isLoggedIn,
                pageTitle: 'Edit product',
                path: '/admin/edit-product',
                editing: editMode === 'true',
                hasError: false,
                product: product,
                errorMessage: null,
                validationErrors: [],
            });
        })
        .catch((err) => {
            const error = new Error(err);
            error.httpStatusCode = 500;
            return next(error);
        });
};

exports.postEditProduct = (req, res, next) => {
    const prodId = req.body.productId;
    const updatedTitle = req.body.title;
    const updatedPrice = req.body.price;
    const image = req.file;
    const updatedDescription = req.body.description;
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(422).render('admin/edit-product', {
            isAuthenticated: req.session.isLoggedIn,
            pageTitle: 'Edit product',
            path: '/admin/edit-product',
            editing: true,
            hasError: true,
            product: {
                title: updatedTitle,
                price: updatedPrice,
                description: updatedDescription,
                _id: prodId,
            },
            errorMessage: errors.array()[0].msg,
            validationErrors: errors.array(),
        });
    }

    Product.findById(prodId)
        .then((product) => {
            // only the user who created the product can edit it
            if (!product || product.userId.toString() !== req.user._id.toString()) {
                return res.redirect('/');
            }
            product.title = updatedTitle;
            product.price = updatedPrice;
            product.description = updatedDescription;
            // keep the old image unless a new one was uploaded
            if (image) {
                fileHelper.deleteFile(product.imageUrl);
                product.imageUrl = '/' + image.path;
            }

            //automatic update if on existing object
            return product.save().then((result) => {
                // we only redirect after update was successful!
                res.redirect('/admin/products');
            });
        })
        .catch((err) => {
            const error = new Error(err);
            error.httpStatusCode = 500;
            return next(error);
        });
};

exports.getProducts = (req, res, next) => {
    const page = getPage(req);
    const filter = { userId: req.user._id };
    let totalItems;

    Product.countDocuments(filter)
        .then((numProducts) => {
            totalItems = numProducts;
            // .select('title price -_id')
            // .populate('userId', 'name') //the id will always be retrieved unless specifically excluded
            return findPage(Product.find(filter), page);
        })
        .then((products) => {
            res.render('admin/products', {
                isAuthenticated: req.session.isLoggedIn,
                prods: products,
                pageTitle: 'Admin Products',
                path: '/admin/products',
                ...getPagination(page, totalItems),
            });
        })
        .catch((err) => {
            const error = new Error(err);
            error.httpStatusCode = 500;
            return next(error);
        });
};

exports.deleteProduct = (req, res, next) => {
    const prodId = req.params.productId;
    // only finds and deletes the product if it belongs to the logged-in user
    Product.findOne({ _id: prodId, userId: req.user._id })
        .then((product) => {
            if (!product) {
                throw new Error('Product not found.');
            }
            fileHelper.deleteFile(product.imageUrl);
            return Product.deleteOne({ _id: prodId, userId: req.user._id });
        })
        .then(() => {
            console.log('DESTROYED PRODUCT');
            res.status(200).json({
                message: "Succees"
            });
        })
        .catch((err) => {
            res.status(500).json({
                message: "Deleting product failed!"
            });
        });
};
