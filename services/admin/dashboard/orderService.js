const transactionModel = require("../../../models/transactions");

const getPendingOrders = async () => {

    return await transactionModel.countDocuments({
        status:"pending"
    });

};

const getSuccessfulOrders = async () => {

    return await transactionModel.countDocuments({
        status:"success"
    });

};

const getFailedOrders = async () => {

    return await transactionModel.countDocuments({
        status:"failed"
    });

};

module.exports = {
    getPendingOrders,
    getSuccessfulOrders,
    getFailedOrders
};