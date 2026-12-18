import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Container, Button, Image, CloseButton, ListGroup, Form } from "react-bootstrap";
import {
	addToShoppingCart,
	removeFromShoppingCart,
	removeOneFromShoppingCart,
	clearShoppingCart
} from "../redux/shoppingCartSlice";
import PaymentForm from "./PaymentForm.js";
import { usePayment, useError, useAuth } from "../utils/Contexts";
import { useRenderContent } from "../utils/ContentUtils";
import { Navigate, Link } from "react-router-dom";


const ShoppingCart = ({ fetchDynamicData, postDynamicData, updateDynamicData }) => {
	const renderContent = useRenderContent();
    const { displayError } = useError();
    const { clientSecret, setClientSecret } = usePayment();
	const shoppingCart = useSelector((state) => state.shoppingCart.shoppingCart);
	const dispatch = useDispatch();
	const cartItems = Object.values(shoppingCart);
	const cartEntries = Object.entries(shoppingCart);
	const [chosenPart, setChosenPart] = useState("");
	const [formFields, setFormFields] = useState({
		AddressMode: "default",
		TotalPrice: 0,
		Items: {},
	});
	const [showPaymentForm, setShowPaymentForm] = useState(false);
	const [showConfirmOrder, setShowConfirmOrder] = useState(false);
	const [currentOrder, setCurrentOrder] = useState(null);
	const { currentUser, isLoading } = useAuth();
	const customerUserId = currentUser?.RoleID === 2 ? currentUser.UserID : null;
	const [addresses, setAddresses] = useState([]);
	const [addressesLoading, setAddressesLoading] = useState(true);
	const [submitting, setSubmitting] = useState(false);

	useEffect(() => {
		let active = true;
		setAddresses([]);
		setFormFields((previous) => ({ ...previous, AddressMode: "default" }));

		if (!customerUserId) {
			setAddressesLoading(false);
			return;
		}

		setAddressesLoading(true);
		const loadAddresses = async () => {
			try {
				const data = await fetchDynamicData(null, "profile/addresses", null);
				if (active) setAddresses(data || []);
			} catch (error) {
				if (active) displayError(error);
			} finally {
				if (active) setAddressesLoading(false);
			}
		};

		loadAddresses();
		return () => { active = false; };
	}, [customerUserId, fetchDynamicData, displayError]);

	const savedBilling = addresses.find((address) => address.AddressTypeID === 1);
	const savedShipping = addresses.find((address) => address.AddressTypeID === 2);
	const billingAddress = formFields.AddressMode === "shipping" ? savedShipping : formFields.AddressMode === "billing" ? savedBilling : savedBilling || savedShipping;
	const shippingAddress = formFields.AddressMode === "billing" ? savedBilling : formFields.AddressMode === "shipping" ? savedShipping : savedShipping || savedBilling;

	const checkoutDisabled = isLoading || !customerUserId || addressesLoading || !billingAddress || !shippingAddress || submitting || showPaymentForm || showConfirmOrder;

	const formatAddress = (address) => [
		address?.Street,
		[address?.PostalCode, address?.City].filter(Boolean).join(" "),
		address?.State,
		address?.Country
	].filter(Boolean).join(", ");


	const sortingId = (key) => parseInt(key.split('_')[1], 10);
	const usedPartsItems = cartEntries
		.filter(([partKey, partVal]) => partVal.table === "usedParts");
	const otherItems = cartEntries
		.filter(([partKey, partVal]) => partVal.table !== "usedParts");

	const orderedItems = otherItems.sort(([keyA, partValA], [keyB, partValB]) => {
		if (partValA.table === partValB.table) {
			return sortingId(keyA) - sortingId(keyB);
		} else {
			return partValA.table.localeCompare(partValB.table);
		}
	});

	const sortedItems = [...usedPartsItems, ...orderedItems];
	const allCurrentItems = sortedItems.map(item => item[1]);

	//console.log(sortedItems.map(item => item[1].Price || item[1].totalPrice));

	const totalPrice = sortedItems.map(item => item[1])
		.filter(i => i && i.Price || i.totalPrice) // Filter out non-component entries
		.reduce((acc, i) => acc + (parseFloat(i.Price || i.totalPrice) || 0) * parseInt(i.quantity || 1), 0);

	const vatPrice = parseFloat(totalPrice * 1.255);
	const processingFee = parseFloat(totalPrice < 2000 ? totalPrice * 0.1 : 200);

	const handleAddToCart = (item) => {
		const newItem = {
			...item,
			table: "part",
			quantity: 1 // Set default quantity to 1
		};
		dispatch(addToShoppingCart(newItem));
	};

	const handleRemoveFromCart = (itemId) => {
		dispatch(removeFromShoppingCart(itemId));
	};

	const handleRemoveOneFromCart = (itemId) => {
		dispatch(removeOneFromShoppingCart(itemId));
	};

	const handleClearCart = () => {
		dispatch(clearShoppingCart());
	};
	
	const toggleChoosePart = (newChoice) => {
		if (chosenPart === newChoice) {
			setChosenPart("");
		} else {
			setChosenPart(newChoice);
		}
	};

	const handleSubmit = async (payment) => {
		if (checkoutDisabled) return;
		setSubmitting(true);

		try {
			const paymentData = await postDynamicData({
				...formFields,
				TotalPrice: totalPrice,
				Items: allCurrentItems,
				OrderOnly: payment === "nopayment"
			}, "orders/add");

			if (paymentData && paymentData.clientSecret && paymentData.id) {
				setClientSecret(paymentData.clientSecret);
				setCurrentOrder(paymentData.id);
				if (payment === "payment") setShowPaymentForm(true);
				if (payment === "nopayment") setShowConfirmOrder(true);
			} else {
				throw new Error("Could not initiate payment. No client secret received!");
			}
		} catch (error) {
			displayError(error);
			console.error(error);
		} finally {
			setSubmitting(false);
		}
	};

	const handlePaymentSuccess = async (transactionId) => {
		const verifyPayment = await updateDynamicData({ TransactionID: transactionId }, `orders/update/${currentOrder}/verify`, null, null);
		if (verifyPayment) {
			displayError("Order Succeeded!", "success");
			handleClearCart();
			setShowPaymentForm(false);
			setShowConfirmOrder(false);
			return <Navigate to="/profile" />;
			
		} else {
			displayError("Payment failed!")
		}
	};
	
	const cancelPayment = () => {
		setShowPaymentForm(false);
	};	

	const cancelOrder = () => {
		setShowConfirmOrder(false);
	};
	
	const formatString = str => str.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^./, c => c.toUpperCase());

	const renderNestedObject = (nestedObj) => {
		return (
			<ListGroup>
				{Object.entries(nestedObj).map(([key, value], idx) => (
					<ListGroup.Item key={idx}>
						<span>
							<b>{key}</b>:{" "}
						</span>
					{typeof value === "object" && value !== null ? (
						renderNestedObject(value)
					) : (
						<span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
							{value}
						</span>
					)}
					</ListGroup.Item>
				))}
			</ListGroup>
		);
	};

	const renderAddressSelection = () => {
		if (isLoading || addressesLoading) {
			return <p>{renderContent("shoppingcart.message.loading_addresses", "Loading addresses...")}</p>;
		}

		if (!customerUserId) {
			return (
				<p>
					{renderContent("shoppingcart.message.customer_required", "Sign in with a customer account to place an order.")}{" "}
					<Link to="/signin">{renderContent("shoppingcart.button.signin", "Sign in")}</Link>
				</p>
			);
		}

		return (
			<div className="border rounded p-3 my-3">
				{savedBilling && savedShipping ? (
					<Form.Group className="mb-3" controlId="orderAddressMode">
						<Form.Label>{renderContent("shoppingcart.label.address_selection", "Order addresses")}</Form.Label>
						<Form.Select
							value={formFields.AddressMode}
							disabled={submitting || showPaymentForm || showConfirmOrder}
							onChange={(event) => setFormFields({ ...formFields, AddressMode: event.target.value })}
						>
							<option value="default">{renderContent("shoppingcart.option.address_default", "Use saved billing and shipping addresses")}</option>
							<option value="billing">{renderContent("shoppingcart.option.address_billing", "Use billing address for both")}</option>
							<option value="shipping">{renderContent("shoppingcart.option.address_shipping", "Use shipping address for both")}</option>
						</Form.Select>
					</Form.Group>
				) : (
					<p>{savedBilling || savedShipping
						? renderContent("shoppingcart.message.single_address", "Your saved address will be used for both billing and shipping.")
						: renderContent("shoppingcart.message.no_address", "Add a billing or shipping address in your profile before ordering.")}
					</p>
				)}
				{billingAddress && shippingAddress && (
					<>
						<p><strong>{renderContent("shoppingcart.label.billing_address", "Billing address")}:</strong> {formatAddress(billingAddress)}</p>
						<p><strong>{renderContent("shoppingcart.label.shipping_address", "Shipping address")}:</strong> {formatAddress(shippingAddress)}</p>
					</>
				)}
				<Link to="/profile">{renderContent("shoppingcart.button.edit_addresses", "Edit saved addresses")}</Link>
			</div>
		);
	};

	const renderShoppingCartItems = () => {
		if (sortedItems) {
			return (
				<ListGroup className="parts-details">
					{sortedItems.map(([partKey, partVal]) => (
						<ListGroup key={partKey} className="mb-4">
							<ListGroup.Item onClick={() => toggleChoosePart(partVal.Name)}>{formatString(partKey)}: <b>{partVal.Name}</b> | <b>{parseFloat(partVal.Price || partVal.totalPrice).toFixed(2)}</b>€ | <b># {partVal.quantity || 1}</b></ListGroup.Item>
								{Object.keys(partVal).map((key, idx) => chosenPart === partVal.Name && (
								<ListGroup.Item onClick={() => toggleChoosePart(partVal.Name)} key={idx}>
									<span>
										<b>{formatString(key)}</b>:{" "}
									</span>
						
									{key === "Image" ? (
										<Image
											src={process.env.PUBLIC_URL + "/product_images/" + partVal[key]}
											alt={partVal.Name}
											className="part-image mb-3"
											style={{ width: "100px", height: "auto" }}
										/>
									) : key === "Url" || key === "Image_Url" ? (
										<a href={partVal[key]} target="_blank" rel="noopener noreferrer">
											{partVal[key]}
										</a>
									//) : partVal.table === "completedBuild" ? (
									) : typeof partVal[key] === "object" && partVal[key] !== null ? (
										renderNestedObject(partVal[key])
									) : (
										<span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
											{partVal[key]}
										</span>
									)}
								</ListGroup.Item>
							))}
							{partKey !== "completedBuild" && (
								<Button className="user-select-button" onClick={() => handleRemoveOneFromCart(partKey)}>
									{renderContent("shoppingcart.button.remove_one", "Remove 1 item from cart")}
								</Button>
							)}
							<Button className="user-select-button" onClick={() => handleRemoveFromCart(partKey)}>
								{renderContent("shoppingcart.button.remove_all", "Remove all items from cart")}
							</Button>
						</ListGroup>
					))}
                    <ListGroup.Item>
                        {(totalPrice && totalPrice > 0) ? (
                            <p>
                                {renderContent("shoppingcart.label.processing_fee", "Processing fee:")} <b>{(processingFee).toFixed(2)}</b>€
                            </p>
                        ) : (
                            <p>{renderContent("shoppingcart.message.no_price", "No price could be calculated!")}</p>
                        )}
                    </ListGroup.Item>
                    <ListGroup.Item>
                        {(totalPrice && totalPrice > 0) ? (
                            <p>
                                {renderContent("shoppingcart.label.total_price", "Total price:")} <b>{(vatPrice+processingFee).toFixed(2)}</b>€ (Incl. VAT 25.5%)
                            </p>
                        ) : (
                            <p>{renderContent("shoppingcart.message.no_price", "No price could be calculated!")}</p>
                        )}
                    </ListGroup.Item>
				</ListGroup>
			);
		} else {
			return <p>{renderContent("shoppingcart.message.error", "Something went wrong!")}</p>;
		}
	};


	return (
		<div>
			<Button className="user-select-button" onClick={() => handleClearCart()}>
				{renderContent("shoppingcart.button.clear_cart", "Clear Cart")}
			</Button>
			{renderAddressSelection()}
			{allCurrentItems && (
				 <>
				<Button className="user-select-button" onClick={() => handleSubmit("payment")} disabled={checkoutDisabled}>
					{renderContent("shoppingcart.button.proceed", "Proceed with order")}
				</Button>
				<Button className="user-select-button" onClick={() => handleSubmit("nopayment")} disabled={checkoutDisabled}>
					{renderContent("shoppingcart.button.proceed_nopay", "Proceed with order without paying")}
				</Button>
				</>
			)}
			{showPaymentForm && clientSecret && (
				<PaymentForm
					clientSecret={clientSecret}
					onPaymentSuccess={handlePaymentSuccess}
					onCancel={cancelPayment}
				/>
			)}
			{showConfirmOrder && currentOrder && (
				<div>
				<Button onClick={() => handlePaymentSuccess(null)}>
					{renderContent("shoppingcart.button.confirm_nopay", "Confirm order")}
				</Button>
				<Button onClick={() => cancelOrder()}>
					{renderContent("shoppingcart.button.decline_nopay", "Decline order")}
				</Button>
				</div>
			)}
			<br />
			<br />
			<br />
			{renderShoppingCartItems()}
			
		</div>
	);
};

export default ShoppingCart;
