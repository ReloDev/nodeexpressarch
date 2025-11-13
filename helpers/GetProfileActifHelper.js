const db = require('../config/db');

class GetProfileActifHelper {
  static async getProfileActif(user) {
    try {
      let profilActif = await db.UserProfile.findOne({
        where: {
          user_id: user.id,
          is_actif: true
        }
      });

      if (!profilActif) {
        profilActif = await db.UserProfile.findOne({
          where: { user_id: user.id }
        });

        if (profilActif) {
          profilActif.is_actif = true;
          await profilActif.save();
        }
      }

      profilActif = await db.UserProfile.findOne({
        where: {
          user_id: user.id,
          is_actif: true
        }
      });

      if (!profilActif) {
        throw new Error("Aucun profil actif trouvé pour cet utilisateur");
      }

      // Extract model name from full class path (e.g., "App\Models\Shop" -> "Shop")
      const modelTypeParts = profilActif.model_type.split('\\');
      const modelName = modelTypeParts[modelTypeParts.length - 1];

      return {
        model_type: profilActif.model_type,
        model_id: profilActif.model_id,
        model: modelName
      };
    } catch (error) {
      throw new Error("Erreur lors de la récupération du profil actif : " + error.message);
    }
  }
}

module.exports = GetProfileActifHelper;