// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract CertificateRegistry is Ownable {
    struct Certificate {
        bytes32 certId;
        address issuer;
        bytes32 fileHash;
        string  cid;           // IPFS CID (PDF/metadata bundle)
        uint256 issuedAt;
        bool revoked;
        string revokeReason;
    }

    mapping(bytes32 => Certificate) private _certs;
    mapping(address => bool) public isIssuer;

    event IssuerAdded(address indexed issuer);
    event IssuerRemoved(address indexed issuer);
    event Issued(bytes32 indexed certId, address indexed issuer, bytes32 fileHash, string cid);
    event Revoked(bytes32 indexed certId, address indexed issuer, string reason);

    constructor(address initialOwner) Ownable(initialOwner) {}

    modifier onlyIssuerRole() {
        require(isIssuer[msg.sender], "NOT_ISSUER");
        _;
    }

    function addIssuer(address account) external onlyOwner {
        isIssuer[account] = true;
        emit IssuerAdded(account);
    }

    function removeIssuer(address account) external onlyOwner {
        isIssuer[account] = false;
        emit IssuerRemoved(account);
    }

    function issue(bytes32 certId, bytes32 fileHash, string calldata cid) external onlyIssuerRole {
        require(_certs[certId].issuedAt == 0, "ALREADY_ISSUED");
        _certs[certId] = Certificate({
            certId: certId,
            issuer: msg.sender,
            fileHash: fileHash,
            cid: cid,
            issuedAt: block.timestamp,
            revoked: false,
            revokeReason: ""
        });
        emit Issued(certId, msg.sender, fileHash, cid);
    }

    function revoke(bytes32 certId, string calldata reason) external {
        Certificate storage c = _certs[certId];
        require(c.issuedAt != 0, "NOT_FOUND");
        require(msg.sender == c.issuer || msg.sender == owner(), "NO_PERMISSION");
        require(!c.revoked, "ALREADY_REVOKED");
        c.revoked = true;
        c.revokeReason = reason;
        emit Revoked(certId, c.issuer, reason);
    }

    function get(bytes32 certId) external view returns (Certificate memory) {
        return _certs[certId];
    }

    function isValid(bytes32 certId, bytes32 fileHash) external view returns (bool valid, bool revoked) {
        Certificate storage c = _certs[certId];
        if (c.issuedAt == 0) return (false, false);
        return (c.fileHash == fileHash && !c.revoked, c.revoked);
    }
}
