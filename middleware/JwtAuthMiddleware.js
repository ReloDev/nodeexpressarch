const { verifyToken } = require('../config/jwt'); 
const db = require('../config/db');
const ResponseHelper = require('../helpers/ResponseHelper');

const JwtAuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    console.log('🔍 AUTH HEADER:', authHeader);
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ResponseHelper.apiResponse(
        res,
        401,
        {},
        req.query.lang === 'fr' ? 'Token non fourni' : 'Token not provided',
        false
      );
    }

    const token = authHeader.substring(7);
    console.log('🔍 TOKEN EXTRAIT:', token.substring(0, 50) + '...');
    
    try {
      const decoded = await verifyToken(token);
      
      console.log('✅ TOKEN DÉCODÉ AVEC SUCCÈS:', JSON.stringify(decoded, null, 2));
      
      const userId = parseInt(decoded.sub) ;
      
      console.log('🔍 USER ID EXTRAIT:', userId);
      
      if (!userId) {
        console.error('❌ AUCUN ID DANS LE TOKEN');
        return ResponseHelper.apiResponse(
          res,
          401,
          {},
          req.query.lang === 'fr' ? 'Token invalide - pas d\'ID' : 'Invalid token - no ID',
          false
        );
      }

      console.log('🔍 RECHERCHE UTILISATEUR AVEC ID:', userId);
      
      const user = await db.User.findOne({
        where: { id: userId },
        attributes: { exclude: ['password'] }
      });

      console.log('🔍 UTILISATEUR TROUVÉ:', user ? `Oui (ID: ${user.id})` : 'Non');

      if (!user) {
        console.error(`❌ UTILISATEUR NON TROUVÉ POUR ID: ${userId}`);
        return ResponseHelper.apiResponse(
          res,
          401,
          {},
          req.query.lang === 'fr' ? 'Utilisateur non trouvé' : 'User not found',
          false
        );
      }


    

      req.user = user;
      req.userId = user.id;
      req.decoded = decoded;
      
      console.log('✅ AUTHENTIFICATION RÉUSSIE POUR USER ID:', user.id);

      next();

    } catch (err) {
      console.error('❌ ERREUR VÉRIFICATION TOKEN:', {
        name: err.name,
        message: err.message,
        stack: err.stack
      });
      
      if (err.name === 'TokenExpiredError') {
        return ResponseHelper.apiResponse(
          res,
          401,
          {},
          req.query.lang === 'fr' ? 'Token expiré' : 'Token expired',
          false
        );
      }
      
      if (err.name === 'JsonWebTokenError') {
        return ResponseHelper.apiResponse(
          res,
          401,
          {},
          req.query.lang === 'fr' ? 'Token invalide' : 'Invalid token',
          false
        );
      }

      return ResponseHelper.apiResponse(
        res,
        401,
        {},
        req.query.lang === 'fr' ? `Erreur d'authentification: ${err.message}` : `Authentication error: ${err.message}`,
        false
      );
    }

  } catch (error) {
    console.error('❌ ERREUR FATALE MIDDLEWARE:', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });
    return ResponseHelper.apiResponse(
      res,
      500,
      {},
      req.query.lang === 'fr' ? 'Erreur serveur' : 'Server error',
      false
    );
  }
};

const verifySocketToken = async (token) => {
  try {
    const cleanToken = token?.replace(/^Bearer\s+/i, '');
    const decoded = await verifyToken(cleanToken);
    const userId = decoded.sub || decoded.userId || decoded.id || decoded.user_id;
    
    if (!userId) {
      throw new Error('Token invalide - ID utilisateur manquant');
    }
    
    const user = await db.User.findOne({
      where: { id: userId },
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      throw new Error('Utilisateur non trouvé');
    }



    return {
      userId: user.id,
      reference: user.reference,
      user: user
    };

  } catch (error) {
    console.error('❌ Erreur Socket.IO:', error.message);
    throw error;
  }
};

module.exports = { JwtAuthMiddleware, verifySocketToken };