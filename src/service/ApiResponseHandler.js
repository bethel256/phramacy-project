export async function responseHandler(request) {
  if (!(request instanceof Promise)) return;

  return request
    .then((res) => {
      return {
        status: res.status,
        data: res.data,
        success: true,
        error: "",
      };
    })
    .catch((error) => {
      const responseData = error?.response?.data;
      const extractedMessage =
        responseData?.message ||
        responseData?.error ||
        responseData?.details ||
        (Array.isArray(responseData?.errors)
          ? responseData.errors.join(", ")
          : null) ||
        (typeof responseData === "string" ? responseData : null) ||
        error.message;

      // this is true when the request gets to the server
      // and there is some error on the server
      if (error.response) {
        return {
          success: false,
          data: null,
          status: error.response.status,
          error: extractedMessage,
        };
      }
      // this is true when the request cant get to the server
      // eg. connection error
      if (error.request) {
        return {
          success: false,
          data: null,
          status: error.code,
          error: error.message,
        };
      }
    });
}
