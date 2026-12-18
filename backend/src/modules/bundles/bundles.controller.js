const bundlesService = require('./bundles.service');

async function getBundles(req, res, next) {
  try {
    const bundles = await bundlesService.getBundles(req.query);
    res.json(bundles);
  } catch (error) {
    next(error);
  }
}

async function getBundleById(req, res, next) {
  try {
    const bundle = await bundlesService.getBundleById(req.params.id);
    if (!bundle) {
      return res.status(404).json({ message: 'Bundle not found' });
    }
    res.json(bundle);
  } catch (error) {
    next(error);
  }
}

async function getBundleBySlug(req, res, next) {
  try {
    const bundle = await bundlesService.getBundleBySlug(req.params.slug);
    if (!bundle) {
      return res.status(404).json({ message: 'Bundle not found' });
    }
    res.json(bundle);
  } catch (error) {
    next(error);
  }
}

async function createBundle(req, res, next) {
  try {
    const bundle = await bundlesService.createBundle(req.body);
    res.status(201).json(bundle);
  } catch (error) {
    next(error);
  }
}

async function updateBundle(req, res, next) {
  try {
    const bundle = await bundlesService.updateBundle(req.params.id, req.body);
    res.json(bundle);
  } catch (error) {
    next(error);
  }
}

async function deleteBundle(req, res, next) {
  try {
    await bundlesService.deleteBundle(req.params.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

async function checkApplicableBundles(req, res, next) {
  try {
    const { cartItems } = req.body;
    const applicableBundles = await bundlesService.getApplicableBundles(cartItems);
    res.json(applicableBundles);
  } catch (error) {
    next(error);
  }
}

const bundlesController = {
  getBundles,
  getBundleById,
  getBundleBySlug,
  createBundle,
  updateBundle,
  deleteBundle,
  checkApplicableBundles,
};

module.exports = bundlesController;
