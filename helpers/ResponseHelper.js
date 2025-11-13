class ResponseHelper {
  static apiResponse(res, status, data, message = '', success = true) {
    const appMode = process.env.APP_MODE || 'DEVELOPMENT';

    if (appMode === 'PRODUCTION' && status === 500) {
      message = "Une erreur s'est produite";
    }


    if (status === 401) {
      return res.status(401).json({
        message: message,
        data: data,
        success: success
      });
    }

    return res.status(200).json({
      status_code: status,
      messages: message,
      data: data,
      success: success
    });
  }

  static paginateData(data, key, pagination) {
    return {
      [key]: data,
      pagination: {
        current_page: pagination.currentPage || 1,
        per_page: pagination.perPage || 15,
        total: pagination.total || 0,
        last_page: pagination.lastPage || 1,
        from: pagination.from || 0,
        to: pagination.to || 0
      }
    };
  }
}

module.exports = ResponseHelper;