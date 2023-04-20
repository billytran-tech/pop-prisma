SELECT
  `pop`.`User`.`id` AS `userId`,
  `pop`.`User`.`wallet` AS `wallet`,
  `pop`.`UserProfile`.`name` AS `name`,
  IFNULL(`bb`.`balloonsBought`, 0) AS `amount`,
  IFNULL(`bb`.`createdAt`, `pop`.`User`.`createdAt`) AS `createdAt`
FROM
  (
    (
      `pop`.`User`
      LEFT JOIN (
        SELECT
          `pop`.`GamePlay`.`userId` AS `userId`,
          sum(`pop`.`GamePlay`.`balloonsBought`) AS `balloonsBought`,
          `pop`.`Game`.`createdAt` AS `createdAt`
        FROM
          (
            `pop`.`GamePlay`
            LEFT JOIN `pop`.`Game` ON(`pop`.`GamePlay`.`gameId` = `pop`.`Game`.`id`)
          )
        WHERE
          `pop`.`Game`.`createdAt` >= CURRENT_TIMESTAMP() - INTERVAL 1 DAY
        GROUP BY
          `pop`.`GamePlay`.`userId`
      ) `bb` ON(`bb`.`userId` = `pop`.`User`.`id`)
    )
    LEFT JOIN `pop`.`UserProfile` ON(`pop`.`User`.`id` = `pop`.`UserProfile`.`userId`)
  )