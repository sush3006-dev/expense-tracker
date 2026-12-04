package com.example.data

object MockData {
    const val CURRENT_USER_ID = "m1"

    val defaultCommunity = FlatCommunityInfo(
        name = "Flat 402 · Cedar Loft",
        inviteCode = "482916",
        monthlyContriPerMember = 4000,
        activeMonth = "Dec",
        availableMonths = listOf("Oct", "Nov", "Dec")
    )

    val flatmates = listOf(
        Flatmate(
            id = "m1",
            name = "Aarav Mehta",
            initials = "AM",
            room = "Room 1A",
            email = "aarav.mehta@cedarloft.in",
            role = MemberRole.ADMIN,
            originalContri = 4000,
            avatarColorIndex = 0
        ),
        Flatmate(
            id = "m2",
            name = "Rohan Kulkarni",
            initials = "RK",
            room = "Room 1B",
            email = "rohan.k@cedarloft.in",
            role = MemberRole.SUB_ADMIN,
            originalContri = 4000,
            avatarColorIndex = 1
        ),
        Flatmate(
            id = "m3",
            name = "Devika Nair",
            initials = "DN",
            room = "Room 2A",
            email = "devika.nair@cedarloft.in",
            role = MemberRole.MEMBER,
            originalContri = 4000,
            avatarColorIndex = 2
        ),
        Flatmate(
            id = "m4",
            name = "Kabir Sharma",
            initials = "KS",
            room = "Room 2B",
            email = "kabir.sharma@cedarloft.in",
            role = MemberRole.MEMBER,
            originalContri = 4000,
            avatarColorIndex = 3
        ),
        Flatmate(
            id = "m5",
            name = "Meera Iyer",
            initials = "MI",
            room = "Room 3A",
            email = "meera.iyer@cedarloft.in",
            role = MemberRole.MEMBER,
            originalContri = 4000,
            avatarColorIndex = 4
        ),
        Flatmate(
            id = "m6",
            name = "Siddharth Joshi",
            initials = "SJ",
            room = "Room 3B",
            email = "siddharth.j@cedarloft.in",
            role = MemberRole.MEMBER,
            originalContri = 4000,
            avatarColorIndex = 5
        )
    )

    val initialLedgerEntries = listOf(
        // December (Current Month)
        LedgerEntry(
            id = "l1",
            monthKey = "Dec",
            dateLabel = "27 Dec",
            memberId = "m2",
            memberName = "Rohan Kulkarni",
            note = "Monthly Contri Refill · UPI",
            amount = 4000,
            type = LedgerType.REFILL
        ),
        LedgerEntry(
            id = "l2",
            monthKey = "Dec",
            dateLabel = "25 Dec",
            memberId = "m3",
            memberName = "Devika Nair",
            note = "Fresh veggies, milk & bread",
            amount = 1420,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l3",
            monthKey = "Dec",
            dateLabel = "22 Dec",
            memberId = "m1",
            memberName = "Aarav Mehta",
            note = "Fiber broadband monthly bill",
            amount = 1179,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l4",
            monthKey = "Dec",
            dateLabel = "19 Dec",
            memberId = "m4",
            memberName = "Kabir Sharma",
            note = "20L drinking water cans (x8)",
            amount = 720,
            type = LedgerType.OWN
        ),
        LedgerEntry(
            id = "l5",
            monthKey = "Dec",
            dateLabel = "16 Dec",
            memberId = "m5",
            memberName = "Meera Iyer",
            note = "Cook & housekeeping monthly pay",
            amount = 6500,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l6",
            monthKey = "Dec",
            dateLabel = "12 Dec",
            memberId = "m6",
            memberName = "Siddharth Joshi",
            note = "LPG cooking cylinder refill",
            amount = 910,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l7",
            monthKey = "Dec",
            dateLabel = "09 Dec",
            memberId = "m2",
            memberName = "Rohan Kulkarni",
            note = "Dishwash liquid, mop & trash bags",
            amount = 860,
            type = LedgerType.OWN
        ),
        LedgerEntry(
            id = "l8",
            monthKey = "Dec",
            dateLabel = "05 Dec",
            memberId = "m1",
            memberName = "Aarav Mehta",
            note = "Monthly pantry restock (rice, atta, dal)",
            amount = 3840,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l9",
            monthKey = "Dec",
            dateLabel = "02 Dec",
            memberId = "m5",
            memberName = "Meera Iyer",
            note = "Coffee beans & tea powder",
            amount = 680,
            type = LedgerType.OWN
        ),
        LedgerEntry(
            id = "l10",
            monthKey = "Dec",
            dateLabel = "01 Dec",
            memberId = "m4",
            memberName = "Kabir Sharma",
            note = "Electricity common meter split",
            amount = 1630,
            type = LedgerType.CONTRI
        ),

        // November
        LedgerEntry(
            id = "l11",
            monthKey = "Nov",
            dateLabel = "26 Nov",
            memberId = "m3",
            memberName = "Devika Nair",
            note = "Supermarket monthly groceries",
            amount = 4280,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l12",
            monthKey = "Nov",
            dateLabel = "18 Nov",
            memberId = "m5",
            memberName = "Meera Iyer",
            note = "Cook & housekeeping pay",
            amount = 6500,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l13",
            monthKey = "Nov",
            dateLabel = "14 Nov",
            memberId = "m1",
            memberName = "Aarav Mehta",
            note = "Electricity + Wi-Fi utilities",
            amount = 3920,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l14",
            monthKey = "Nov",
            dateLabel = "10 Nov",
            memberId = "m6",
            memberName = "Siddharth Joshi",
            note = "Balcony LED bulbs & extension board",
            amount = 940,
            type = LedgerType.OWN
        ),
        LedgerEntry(
            id = "l15",
            monthKey = "Nov",
            dateLabel = "04 Nov",
            memberId = "m2",
            memberName = "Rohan Kulkarni",
            note = "Weekly fresh produce & eggs",
            amount = 2150,
            type = LedgerType.CONTRI
        ),

        // October
        LedgerEntry(
            id = "l16",
            monthKey = "Oct",
            dateLabel = "24 Oct",
            memberId = "m4",
            memberName = "Kabir Sharma",
            note = "Festive diyas & living room lights",
            amount = 1120,
            type = LedgerType.OWN
        ),
        LedgerEntry(
            id = "l17",
            monthKey = "Oct",
            dateLabel = "19 Oct",
            memberId = "m5",
            memberName = "Meera Iyer",
            note = "Cook & maid salary",
            amount = 6500,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l18",
            monthKey = "Oct",
            dateLabel = "11 Oct",
            memberId = "m3",
            memberName = "Devika Nair",
            note = "Kitchen spices, oil & dry rations",
            amount = 4740,
            type = LedgerType.CONTRI
        ),
        LedgerEntry(
            id = "l19",
            monthKey = "Oct",
            dateLabel = "03 Oct",
            memberId = "m1",
            memberName = "Aarav Mehta",
            note = "Broadband + gas cylinder",
            amount = 2110,
            type = LedgerType.CONTRI
        )
    )

    val initialApprovals = listOf(
        // Admin Queue (Pending: Join Request, Contri Renewal, Member Expenses)
        ApprovalItem(
            id = "a1",
            category = ApprovalCategory.JOIN_REQUEST,
            status = ApprovalStatus.PENDING,
            submittedById = "m_new",
            submittedByName = "Ananya Verma",
            submittedByRole = MemberRole.MEMBER,
            isAdminSubmission = false,
            title = "Request to join Flat 402",
            subtitle = "Joined using invite code 482916 · Room 3B sublet",
            amount = null,
            paymentSource = null,
            timestampLabel = "2h ago",
            hasAttachment = false,
            attachmentLabel = null
        ),
        ApprovalItem(
            id = "a2",
            category = ApprovalCategory.CONTRI_RENEWAL,
            status = ApprovalStatus.PENDING,
            submittedById = "m4",
            submittedByName = "Kabir Sharma",
            submittedByRole = MemberRole.MEMBER,
            isAdminSubmission = false,
            title = "Monthly Contri Renewal",
            subtitle = "UPI transfer for January common pool",
            amount = 4000,
            paymentSource = PaymentSource.CONTRI,
            timestampLabel = "4h ago",
            hasAttachment = true,
            attachmentLabel = "UPI_Receipt_Dec27.jpg"
        ),
        ApprovalItem(
            id = "a3",
            category = ApprovalCategory.EXPENSE,
            status = ApprovalStatus.PENDING,
            submittedById = "m3",
            submittedByName = "Devika Nair",
            submittedByRole = MemberRole.MEMBER,
            isAdminSubmission = false,
            title = "D-Mart groceries, oil & lentils",
            subtitle = "Paid from common pool card",
            amount = 1180,
            paymentSource = PaymentSource.CONTRI,
            timestampLabel = "Yesterday",
            hasAttachment = true,
            attachmentLabel = "DMart_Bill_26Dec.jpg"
        ),
        ApprovalItem(
            id = "a4",
            category = ApprovalCategory.EXPENSE,
            status = ApprovalStatus.PENDING,
            submittedById = "m5",
            submittedByName = "Meera Iyer",
            submittedByRole = MemberRole.MEMBER,
            isAdminSubmission = false,
            title = "RO water filter cartridges",
            subtitle = "Paid out of pocket for kitchen purifier",
            amount = 640,
            paymentSource = PaymentSource.OWN,
            timestampLabel = "Yesterday",
            hasAttachment = false,
            attachmentLabel = null
        ),

        // Admin Queue (Rejected member entry)
        ApprovalItem(
            id = "a5",
            category = ApprovalCategory.EXPENSE,
            status = ApprovalStatus.REJECTED,
            submittedById = "m6",
            submittedByName = "Siddharth Joshi",
            submittedByRole = MemberRole.MEMBER,
            isAdminSubmission = false,
            title = "Late-night snacks & soft drinks",
            subtitle = "Submitted under Contri Money",
            amount = 950,
            paymentSource = PaymentSource.CONTRI,
            timestampLabel = "2d ago",
            hasAttachment = false,
            attachmentLabel = null,
            rejectionReason = "Personal snacks are outside the shared kitchen pool. Please resubmit under Own Money."
        ),

        // Sub-Admin Queue (Admin's own submissions for maker-checker verification)
        // Also visible in Member View for the Admin's own personal submissions!
        ApprovalItem(
            id = "a6",
            category = ApprovalCategory.EXPENSE,
            status = ApprovalStatus.PENDING,
            submittedById = "m1",
            submittedByName = "Aarav Mehta",
            submittedByRole = MemberRole.ADMIN,
            isAdminSubmission = true,
            title = "Common electricity bill · Dec",
            subtitle = "Paid via common pool · needs Sub-Admin check",
            amount = 2450,
            paymentSource = PaymentSource.CONTRI,
            timestampLabel = "3h ago",
            hasAttachment = true,
            attachmentLabel = "BESCOM_Dec_Bill.jpg"
        ),
        ApprovalItem(
            id = "a7",
            category = ApprovalCategory.CONTRI_RENEWAL,
            status = ApprovalStatus.PENDING,
            submittedById = "m1",
            submittedByName = "Aarav Mehta",
            submittedByRole = MemberRole.ADMIN,
            isAdminSubmission = true,
            title = "Monthly Contri Refill",
            subtitle = "Admin self-contribution · Sub-Admin verification",
            amount = 4000,
            paymentSource = PaymentSource.CONTRI,
            timestampLabel = "Today",
            hasAttachment = true,
            attachmentLabel = "UPI_Aarav_4000.jpg"
        ),
        ApprovalItem(
            id = "a8",
            category = ApprovalCategory.EXPENSE,
            status = ApprovalStatus.REJECTED,
            submittedById = "m1",
            submittedByName = "Aarav Mehta",
            submittedByRole = MemberRole.ADMIN,
            isAdminSubmission = true,
            title = "Kitchen sink plumber repair",
            subtitle = "Paid from Own Money",
            amount = 820,
            paymentSource = PaymentSource.OWN,
            timestampLabel = "3d ago",
            hasAttachment = false,
            attachmentLabel = null,
            rejectionReason = "Total amount on the handwritten slip was cropped. Please re-upload full receipt."
        )
    )
}
