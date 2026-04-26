describe('Streaming Platform User Flow', () => {
  it('should allow a user to browse and open the video player', () => {
    // 1. Visit the homepage
    cy.visit('/');

    // 2. Verify the hero section loads
    cy.get('h1').should('exist');
    cy.contains('Play').should('be.visible');

    // 3. Click the Play button on the hero
    cy.contains('Play').click();

    // 4. Verify we navigated to the watch page
    cy.url().should('include', '/watch/');

    // 5. Verify the video player container loads
    cy.get('video').should('exist');
    
    // 6. Navigate back
    cy.go('back');
    cy.url().should('eq', Cypress.config().baseUrl + '/');

    // 7. Verify there is a content card and click it
    cy.get('a[href*="/watch/"]').first().click();
    
    // 8. Verify the video player is visible again
    cy.get('video').should('be.visible');
  });
});
